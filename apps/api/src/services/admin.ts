// Panel Admin: ringkasan, daftar mentor, pengguna, dan transaksi (FR-36, FR-37, FR-70).
import type { MentorTier, PaymentStatus, Prisma, Role } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { badRequest, notFound } from "../lib/errors.js";
import { TIER_PRICE } from "./mentoring.js";
import { jenisTransaksi } from "./membership.js";

const HOUR = 3_600_000;
const JAKARTA = 7 * HOUR;
// Sama dengan aturan di services/membership.ts: Pending lebih dari 24 jam menjadi Kedaluwarsa (FR-31).
const PENDING_TTL_MS = 24 * HOUR;

const RANK_LABEL: Record<string, string> = {
  JUARA_1: "Juara 1",
  JUARA_2: "Juara 2",
  JUARA_3: "Juara 3",
  HARAPAN: "Harapan",
  FINALIS: "Finalis",
  PESERTA: "Peserta",
};

const shortDate = (at: Date) =>
  at.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

/** Awal bulan berjalan, waktu Jakarta. */
function monthStart(now: Date) {
  const local = new Date(now.getTime() + JAKARTA);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - JAKARTA);
}

export async function expireStaleTransactions(now = new Date()) {
  await prisma.transaction.updateMany({
    where: { status: "PENDING", createdAt: { lt: new Date(now.getTime() - PENDING_TTL_MS) } },
    data: { status: "EXPIRED" },
  });
}

// ---------- Ringkasan ----------

export async function overview(now = new Date()) {
  await expireStaleTransactions(now);
  const dayAgo = new Date(now.getTime() - 24 * HOUR);
  const start = monthStart(now);
  const activeLombaWhere: Prisma.KegiatanWhereInput = { jenis: "LOMBA", published: true, visibleUntil: { gte: now } };

  const [pendingApplications, pendingResults, failedTransactions24h, activeLomba, apps, results, failed, drafts, paid] =
    await Promise.all([
      prisma.mentorApplication.count({ where: { status: "PENDING" } }),
      prisma.teamReport.count({ where: { kind: "RESULT", status: "PENDING" } }),
      prisma.transaction.count({ where: { status: "FAILED", createdAt: { gte: dayAgo } } }),
      prisma.kegiatan.count({ where: activeLombaWhere }),
      prisma.mentorApplication.findMany({
        where: { status: "PENDING" },
        orderBy: { createdAt: "asc" },
        take: 2,
        select: { id: true, fullName: true, createdAt: true, fields: true },
      }),
      prisma.teamReport.findMany({
        where: { kind: "RESULT", status: "PENDING" },
        orderBy: { createdAt: "asc" },
        take: 2,
        select: { id: true, rank: true, lobby: { select: { teamName: true } }, kegiatan: { select: { title: true } } },
      }),
      prisma.transaction.findMany({
        where: { status: "FAILED", createdAt: { gte: dayAgo } },
        orderBy: { createdAt: "desc" },
        take: 2,
        select: { orderId: true, user: { select: { name: true } }, plan: { select: { name: true } } },
      }),
      prisma.kegiatan.findMany({
        where: { jenis: "LOMBA", published: false, visibleUntil: { gte: now } },
        orderBy: { createdAt: "desc" },
        take: 2,
        select: { id: true, title: true, organizer: true },
      }),
      prisma.transaction.groupBy({
        by: ["planId"],
        where: { status: "PAID", paidAt: { gte: start } },
        _count: { _all: true },
        _sum: { amount: true },
      }),
    ]);

  // planId kosong berarti pembelian Sesi Mentoring (bukan paket membership).
  const planIds = paid.flatMap((p) => (p.planId ? [p.planId] : []));
  const plans = await prisma.plan.findMany({
    where: { id: { in: planIds } },
    select: { id: true, code: true, name: true },
  });
  const byPlan = paid
    .map((row) => {
      if (!row.planId) {
        return { code: "SESI_MENTORING", name: "Sesi Mentoring", count: row._count._all, amount: row._sum.amount ?? 0 };
      }
      const plan = plans.find((p) => p.id === row.planId);
      return { code: plan?.code ?? row.planId, name: plan?.name ?? "Paket", count: row._count._all, amount: row._sum.amount ?? 0 };
    })
    .sort((a, b) => b.amount - a.amount);

  const actions = [
    ...apps.map((a) => ({
      kind: "MENTOR_APPLICATION" as const,
      id: a.id,
      title: `Pengajuan mentor · ${a.fullName}`,
      subtitle: `Masuk ${shortDate(a.createdAt)}${a.fields.length ? ` · bidang ${a.fields.slice(0, 2).join(", ")}` : ""}`,
      href: `/admin/pengajuan-mentor/${a.id}`,
    })),
    ...results.map((r) => ({
      kind: "RESULT_REPORT" as const,
      id: r.id,
      title: `Hasil lomba · ${r.lobby.teamName}`,
      subtitle: `${r.kegiatan.title}${r.rank ? ` · klaim ${RANK_LABEL[r.rank]}` : ""}`,
      href: "/admin/verifikasi-hasil",
    })),
    ...failed.map((t) => ({
      kind: "FAILED_TRANSACTION" as const,
      id: t.orderId,
      title: `Transaksi gagal · ${t.orderId}`,
      subtitle: `${t.plan ? `Langganan ${t.plan.name}` : "Sesi Mentoring"} · ${t.user.name}`,
      href: `/admin/transaksi/${encodeURIComponent(t.orderId)}`,
    })),
    ...drafts.map((k) => ({
      kind: "DRAFT_LOMBA" as const,
      id: k.id,
      title: `Lomba belum terbit · ${k.title}`,
      subtitle: k.organizer,
      href: `/admin/lomba/${k.id}/ubah`,
    })),
  ];

  return {
    counts: { pendingApplications, pendingResults, failedTransactions24h, activeLomba },
    actions,
    payments: { monthStart: start, total: byPlan.reduce((sum, p) => sum + p.amount, 0), byPlan },
  };
}

// ---------- Mentor ----------

export async function listMentors(query: { q?: string; tier?: MentorTier; active?: boolean; page: number; limit: number }) {
  const where: Prisma.MentorWhereInput = {
    ...(query.tier && { tier: query.tier }),
    ...(query.active !== undefined && { active: query.active }),
    ...(query.q && {
      user: {
        OR: [
          { name: { contains: query.q, mode: "insensitive" } },
          { email: { contains: query.q, mode: "insensitive" } },
        ],
      },
    }),
  };
  const [total, rows] = await Promise.all([
    prisma.mentor.count({ where }),
    prisma.mentor.findMany({
      where,
      orderBy: [{ active: "desc" }, { user: { name: "asc" } }, { id: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: {
        id: true, userId: true, tier: true, ratingAvg: true, ratingCount: true, weeklyQuota: true,
        paused: true, active: true, reason: true,
        user: { select: { name: true, email: true, avatarUrl: true } },
      },
    }),
  ]);
  return {
    data: rows.map(({ user, ...m }) => ({ ...m, ...user, price: TIER_PRICE[m.tier] })),
    meta: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) },
  };
}

// ---------- Pengguna ----------

export async function listUsers(query: { q?: string; role?: Role; page: number; limit: number }, now = new Date()) {
  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    ...(query.role && { roles: { some: { role: query.role } } }),
    ...(query.q && {
      OR: [
        { name: { contains: query.q, mode: "insensitive" } },
        { email: { contains: query.q, mode: "insensitive" } },
      ],
    }),
  };
  const [total, rows, free] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: {
        id: true, name: true, email: true, avatarUrl: true, createdAt: true,
        roles: { select: { role: true } },
        campus: { select: { name: true } },
        mentor: { select: { tier: true } },
        lobbiesHosted: {
          where: { status: { not: "DISBANDED" } },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { teamName: true },
        },
        subscriptions: {
          where: { startsAt: { lte: now }, endsAt: { gt: now } },
          orderBy: { endsAt: "desc" },
          take: 1,
          select: { endsAt: true, plan: { select: { code: true, name: true } } },
        },
      },
    }),
    prisma.plan.findUnique({ where: { code: "FREE" }, select: { code: true, name: true } }),
  ]);
  return {
    data: rows.map((u) => {
      const sub = u.subscriptions[0];
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        avatarUrl: u.avatarUrl,
        createdAt: u.createdAt,
        roles: u.roles.map((r) => r.role),
        campus: u.campus?.name ?? null,
        mentorTier: u.mentor?.tier ?? null,
        hostedTeams: u.lobbiesHosted.map((l) => l.teamName),
        plan: sub
          ? { code: sub.plan.code, name: sub.plan.name, endsAt: sub.endsAt }
          : { code: free?.code ?? "FREE", name: free?.name ?? "Free", endsAt: null },
      };
    }),
    meta: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) },
  };
}

// Admin memberi atau mencabut peran ADMIN. Admin tidak bisa mencabut perannya sendiri.
export async function setAdminRole(actorId: string, userId: string, admin: boolean) {
  if (actorId === userId) throw badRequest("Kamu tidak bisa mengubah peran admin akunmu sendiri");
  const user = await prisma.user.findFirst({ where: { id: userId, deletedAt: null }, select: { id: true } });
  if (!user) throw notFound("Pengguna tidak ditemukan");
  if (admin) {
    await prisma.userRole.upsert({
      where: { userId_role: { userId, role: "ADMIN" } },
      update: {},
      create: { userId, role: "ADMIN" },
    });
  } else {
    await prisma.userRole.deleteMany({ where: { userId, role: "ADMIN" } });
  }
  console.info(`[admin] ${actorId} ${admin ? "memberi" : "mencabut"} peran ADMIN untuk ${userId}`);
  const roles = await prisma.userRole.findMany({ where: { userId }, select: { role: true } });
  return { id: userId, roles: roles.map((r) => r.role) };
}

// ---------- Transaksi (FR-37, hanya baca) ----------

const transactionSelect = {
  orderId: true, amount: true, discount: true, mentoringId: true, status: true, createdAt: true, paidAt: true, gatewayRef: true,
  user: { select: { id: true, name: true, email: true } },
  plan: { select: { code: true, name: true } },
} satisfies Prisma.TransactionSelect;

export async function listTransactions(query: { q?: string; status?: PaymentStatus; page: number; limit: number }) {
  await expireStaleTransactions();
  const where: Prisma.TransactionWhereInput = {
    ...(query.status && { status: query.status }),
    ...(query.q && {
      OR: [
        { orderId: { contains: query.q, mode: "insensitive" } },
        { user: { name: { contains: query.q, mode: "insensitive" } } },
        { user: { email: { contains: query.q, mode: "insensitive" } } },
      ],
    }),
  };
  const [total, rows] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: {
        ...transactionSelect,
        webhookEvents: { orderBy: { receivedAt: "desc" }, take: 1, select: { receivedAt: true } },
      },
    }),
  ]);
  return {
    data: rows.map(({ webhookEvents, ...t }) => ({ ...t, jenis: jenisTransaksi(t), lastWebhookAt: webhookEvents[0]?.receivedAt ?? null })),
    meta: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) },
  };
}

export async function getTransaction(orderId: string) {
  await expireStaleTransactions();
  const t = await prisma.transaction.findUnique({
    where: { orderId },
    select: {
      ...transactionSelect,
      coupon: { select: { amount: true, expiresAt: true, usedAt: true } },
      webhookEvents: {
        orderBy: { receivedAt: "desc" },
        select: { id: true, eventKey: true, signatureValid: true, receivedAt: true, payload: true },
      },
    },
  });
  if (!t) throw notFound("Transaksi tidak ditemukan");
  const { webhookEvents, ...rest } = t;
  return {
    ...rest,
    jenis: jenisTransaksi(rest),
    lastWebhookAt: webhookEvents[0]?.receivedAt ?? null,
    webhooks: webhookEvents.map(({ payload, ...w }) => {
      const status = (payload as { transaction_status?: unknown } | null)?.transaction_status;
      return { ...w, status: typeof status === "string" ? status : null };
    }),
  };
}

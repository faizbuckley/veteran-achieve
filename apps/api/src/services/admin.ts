// Panel Admin: daftar mentor, pengguna, dan transaksi (FR-36, FR-37, FR-70). Overview ada di adminOverview.ts.
import type { MentorTier, PaymentStatus, Prisma, Role } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { badRequest, notFound } from "../lib/errors.js";
import { TIER_PRICE } from "./mentoring.js";
import { jenisTransaksi } from "./membership.js";

const HOUR = 3_600_000;
// Sama dengan aturan di services/membership.ts: Pending lebih dari 24 jam menjadi Kedaluwarsa (FR-31).
const PENDING_TTL_MS = 24 * HOUR;

export async function expireStaleTransactions(now = new Date()) {
  await prisma.transaction.updateMany({
    where: { status: "PENDING", createdAt: { lt: new Date(now.getTime() - PENDING_TTL_MS) } },
    data: { status: "EXPIRED" },
  });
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

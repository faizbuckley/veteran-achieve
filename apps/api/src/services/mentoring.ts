// Sesi Mentoring (PRD v0.11): mentor membuka slot 60 menit, pengguna mana pun membeli paket 2 sesi,
// lalu meminta sesi dan menunggu persetujuan mentor (FR-24 sampai FR-28, FR-65 sampai FR-67,
// FR-70 sampai FR-75, FR-80 sampai FR-85). Pembayaran belum dibangun: paket diaktifkan admin.
import { randomUUID } from "node:crypto";
import { type MentorTier, type MentoringStage, type Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { notify } from "./notify.js";
import { calendarStatus, dropSessionEvent } from "./calendar.js";
import { releaseMentoringPayment } from "./membership.js";

// Harga per paket 2 sesi mengikuti tier mentor dan tetap, ditetapkan platform (FR-66, FR-71).
export const TIER_PRICE: Record<MentorTier, number> = { BUDDY: 60_000, ACE: 80_000, VETERAN: 110_000 };
export const priceFor = (m: { tier: MentorTier }) => TIER_PRICE[m.tier];

// Honor 80% dari harga sesi (harga paket dibagi dua); 20% untuk platform (FR-67).
export const honorPerSession = (price: number) => Math.round((price * 0.8) / 2);

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const JAKARTA = 7 * HOUR;
export const SESSION_MS = HOUR; // 60 menit (FR-80)
export const RESPONSE_MS = 24 * HOUR; // batas respons mentor (assumption PRD)
export const MESSAGE_WINDOW_MS = 30 * DAY; // batas memesan kedua sesi (FR-32)
export const AUTO_COMPLETE_MS = 48 * HOUR; // sesi otomatis Selesai bila tidak ditandai (FR-32)

export const TOPICS = [
  "KENALAN_BRAINSTORM",
  "REVIEW_PROPOSAL",
  "REVIEW_DECK",
  "REVIEW_DESAIN",
  "LATIHAN_PRESENTASI",
  "KONSULTASI_BEBAS",
] as const;

// Minggu kapasitas: Senin sampai Minggu, waktu Jakarta (FR-73).
export function weekRange(at: Date) {
  const local = new Date(at.getTime() + JAKARTA);
  const back = (local.getUTCDay() + 6) % 7;
  const monday = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - back);
  const start = new Date(monday - JAKARTA);
  return { start, end: new Date(start.getTime() + 7 * DAY) };
}

// Periode honor: Jumat sampai Kamis, waktu Jakarta (FR-67, assumption PRD).
export function payoutPeriod(at: Date) {
  const local = new Date(at.getTime() + JAKARTA);
  const back = (local.getUTCDay() - 5 + 7) % 7;
  const friday = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - back);
  const start = new Date(friday - JAKARTA);
  return { start, end: new Date(start.getTime() + 7 * DAY) };
}

const mentorCard = {
  id: true, tier: true, weeklyQuota: true, expertise: true, bio: true,
  ratingAvg: true, ratingCount: true, paused: true, reason: true,
  user: { select: { name: true, avatarUrl: true } },
} satisfies Prisma.MentorSelect;

// Mentor tampil di Cari Mentor hanya setelah semua item wajib terisi (FR-84).
const listedWhere = (now: Date): Prisma.MentorWhereInput => ({
  active: true,
  weeklyQuota: { gt: 0 },
  topic1Key: { not: null },
  topic2Key: { not: null },
  competitions: { some: {} },
  slots: { some: { startsAt: { gt: now }, session: null } },
});

async function usedInWeek(mentorIds: string[], at: Date) {
  const { start, end } = weekRange(at);
  const rows = await prisma.mentoringSession.groupBy({
    by: ["mentorId"],
    where: { mentorId: { in: mentorIds }, slot: { startsAt: { gte: start, lt: end } } },
    _count: { _all: true },
  });
  return new Map(rows.map((r) => [r.mentorId, r._count._all]));
}

// Pembayaran Sesi Mentoring yang lewat 24 jam dianggap kedaluwarsa (FR-31). Pembeliannya lalu dibatalkan,
// supaya pembeli tidak terkunci dari membeli lagi (FR-82).
const PAYMENT_TTL_MS = 24 * HOUR;
async function expirePendingPayments(now: Date) {
  await prisma.transaction.updateMany({
    where: { status: "PENDING", mentoringId: { not: null }, createdAt: { lt: new Date(now.getTime() - PAYMENT_TTL_MS) } },
    data: { status: "EXPIRED" },
  });
  const dead = await prisma.transaction.findMany({
    where: { mentoringId: { not: null }, status: { in: ["FAILED", "EXPIRED"] }, mentoring: { status: "PENDING_PAYMENT" } },
    select: { id: true, mentoringId: true },
  });
  for (const row of dead) {
    if (row.mentoringId) await releaseMentoringPayment(prisma, row.id, row.mentoringId);
  }
}

// Pembatalan dan batas respons yang lewat dibersihkan dulu, supaya kuota dan slot selalu akurat.
export async function expireStale(now = new Date()) {
  await expirePendingPayments(now);
  const stale = await prisma.mentoringSession.findMany({
    where: { state: { in: ["MENUNGGU_MENTOR", "USULAN_WAKTU"] }, respondBy: { lt: now } },
    select: { id: true, mentoring: { select: { createdById: true } } },
  });
  for (const row of stale) {
    await prisma.mentoringSession.delete({ where: { id: row.id } });
    await notify(prisma, [row.mentoring.createdById], "SESSION_EXPIRED", "Permintaan sesi kedaluwarsa",
      "Mentor belum merespons dalam 24 jam. Kamu bisa memilih slot lain.");
  }
  await prisma.mentoring.updateMany({
    where: { status: "ACTIVE", messageDeadline: { lt: now } },
    data: { status: "HANGUS" },
  });
  await autoCompleteStale(now);
}

// FR-32: 48 jam setelah jadwal berakhir tanpa tanda mentor, sesi otomatis Selesai, sehingga honor
// masuk rekap dan pembeli bisa memberi ulasan. Laporan CS (FR-76) belum ada, jadi belum dicek.
async function autoCompleteStale(now: Date) {
  const overdue = await prisma.mentoringSession.findMany({
    where: { state: "TERKONFIRMASI", slot: { endsAt: { lt: new Date(now.getTime() - AUTO_COMPLETE_MS) } } },
    select: { id: true, mentoringId: true, mentoring: { select: { price: true, createdById: true } } },
  });
  for (const s of overdue) {
    // Pembaruan bersyarat: dua permintaan bersamaan tidak memproses sesi yang sama dua kali.
    const { count } = await prisma.mentoringSession.updateMany({
      where: { id: s.id, state: "TERKONFIRMASI" },
      data: { state: "SELESAI", completedAt: now, honor: honorPerSession(s.mentoring.price) },
    });
    if (count === 0) continue;
    await notify(prisma, [s.mentoring.createdById], "SESSION_COMPLETED", "Sesi otomatis selesai",
      "Mentor tidak menandai sesi dalam 48 jam, jadi sesi ini ditandai selesai. Beri ulasan untuk mentormu.");
    const sessions = await prisma.mentoringSession.findMany({ where: { mentoringId: s.mentoringId }, select: { state: true } });
    if (sessions.length === 2 && sessions.every((x) => x.state === "SELESAI" || x.state === "HANGUS")) {
      await prisma.mentoring.update({ where: { id: s.mentoringId }, data: { status: "COMPLETED" } });
    }
  }
}

// ---------- Direktori dan profil mentor (FR-24, FR-75) ----------

export async function listMentors(query: { kegiatanId?: string; tier?: MentorTier; page: number; limit: number }) {
  const now = new Date();
  await expireStale(now);
  const where: Prisma.MentorWhereInput = {
    ...listedWhere(now),
    ...(query.tier && { tier: query.tier }),
    ...(query.kegiatanId && { competitions: { some: { kegiatanId: query.kegiatanId } } }),
  };
  const [total, rows] = await Promise.all([
    prisma.mentor.count({ where }),
    prisma.mentor.findMany({
      where,
      orderBy: [{ ratingAvg: "desc" }, { id: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: {
        ...mentorCard,
        competitions: { select: { kegiatan: { select: { id: true, title: true } } } },
        _count: { select: { mentorings: { where: { status: "COMPLETED" } } } },
      },
    }),
  ]);
  const used = await usedInWeek(rows.map((r) => r.id), now);
  return {
    data: rows.map(({ competitions, _count, ...m }) => ({
      ...toCard(m),
      competitions: competitions.map((c) => c.kegiatan),
      teamsGuided: _count.mentorings,
      freeThisWeek: Math.max(0, m.weeklyQuota - (used.get(m.id) ?? 0)),
      availability: availabilityOf(m.paused, m.weeklyQuota - (used.get(m.id) ?? 0)),
    })),
    meta: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) },
  };
}

const availabilityOf = (paused: boolean, free: number) => (paused ? "JEDA" : free <= 0 ? "PENUH" : "TERSEDIA");

function toCard(m: {
  id: string; tier: MentorTier; expertise: string[]; bio: string;
  ratingAvg: number; ratingCount: number; reason: string | null; user: { name: string; avatarUrl: string | null };
}) {
  return {
    id: m.id,
    name: m.user.name,
    avatarUrl: m.user.avatarUrl,
    tier: m.tier,
    price: priceFor(m),
    expertise: m.expertise,
    bio: m.bio,
    ratingAvg: m.ratingAvg,
    ratingCount: m.ratingCount,
    reason: m.reason,
  };
}

export async function getMentor(id: string) {
  const now = new Date();
  await expireStale(now);
  const mentor = await prisma.mentor.findFirst({
    where: { id, ...listedWhere(now) },
    select: {
      ...mentorCard,
      topic1Key: true, topic1Note: true, topic2Key: true, topic2Note: true, company: true, jobRole: true,
      competitions: { select: { kegiatan: { select: { id: true, title: true, deadline: true } } } },
      slots: {
        where: { startsAt: { gt: now }, session: null },
        orderBy: { startsAt: "asc" },
        take: 20,
        select: { id: true, startsAt: true, endsAt: true },
      },
      _count: { select: { mentorings: { where: { status: "COMPLETED" } } } },
    },
  });
  if (!mentor) throw notFound("Mentor tidak ditemukan atau belum tampil");
  const used = (await usedInWeek([id], now)).get(id) ?? 0;
  return {
    ...toCard(mentor),
    company: mentor.company,
    jobRole: mentor.jobRole,
    weeklyQuota: mentor.weeklyQuota,
    freeThisWeek: Math.max(0, mentor.weeklyQuota - used),
    availability: availabilityOf(mentor.paused, mentor.weeklyQuota - used),
    topics: [
      { key: mentor.topic1Key, note: mentor.topic1Note },
      { key: mentor.topic2Key, note: mentor.topic2Note },
    ],
    competitions: mentor.competitions.map((c) => c.kegiatan),
    teamsGuided: mentor._count.mentorings,
    freeSlots: mentor.slots,
  };
}

// ---------- Dashboard mentor (FR-84) ----------

async function mentorOf(userId: string) {
  const mentor = await prisma.mentor.findUnique({ where: { userId }, select: { id: true, userId: true, meetUrl: true, weeklyQuota: true } });
  if (!mentor) throw notFound("Akun ini belum terdaftar sebagai mentor");
  return mentor;
}

export async function ownMentor(userId: string) {
  const now = new Date();
  await expireStale(now);
  const mentor = await prisma.mentor.findUnique({
    where: { userId },
    select: {
      ...mentorCard,
      topic1Key: true, topic1Note: true, topic2Key: true, topic2Note: true, meetUrl: true, company: true, jobRole: true,
      competitions: { select: { kegiatan: { select: { id: true, title: true } } } },
      slots: { orderBy: { startsAt: "asc" }, select: { id: true, startsAt: true, endsAt: true, session: { select: { id: true } } } },
    },
  });
  if (!mentor) throw notFound("Akun ini belum terdaftar sebagai mentor");

  const week = weekRange(now);
  const period = payoutPeriod(now);
  const thisWeek = await prisma.mentoringSession.count({
    where: { mentorId: mentor.id, slot: { startsAt: { gte: week.start, lt: week.end } } },
  });
  const requests = await prisma.mentoringSession.findMany({
    where: { mentorId: mentor.id, state: { in: ["MENUNGGU_MENTOR", "USULAN_WAKTU"] } },
    orderBy: [{ respondBy: "asc" }, { id: "asc" }],
    select: {
      id: true, stage: true, state: true, respondBy: true,
      slot: { select: { startsAt: true, endsAt: true } },
      proposedSlotId: true,
      mentoring: { select: { id: true, buyerNote: true, buyerNoteUpdatedAt: true, createdBy: { select: { name: true } } } },
    },
  });
  const schedule = await prisma.mentoringSession.findMany({
    // Sesi yang sudah lewat tetap tampil sampai ditandai mentor, atau sampai auto-Selesai (FR-32, 48 jam).
    where: { mentorId: mentor.id, state: "TERKONFIRMASI", slot: { endsAt: { gte: new Date(now.getTime() - AUTO_COMPLETE_MS) } } },
    orderBy: { slot: { startsAt: "asc" } },
    select: { id: true, stage: true, slot: { select: { startsAt: true, endsAt: true } }, mentoring: { select: { createdBy: { select: { name: true } } } } },
  });
  // Kartu sesi per pembeli di dashboard mentor (FR-84). Privasi pembeli: hanya nama, fakultas, lomba, catatan.
  const buyerRows = await prisma.mentoring.findMany({
    where: { mentorId: mentor.id, status: { in: ["ACTIVE", "COMPLETED", "HANGUS"] } },
    orderBy: [{ activatedAt: "desc" }, { id: "asc" }],
    take: 30,
    select: {
      id: true, status: true, messageDeadline: true, buyerNote: true, buyerNoteUpdatedAt: true,
      kegiatan: { select: { title: true } },
      createdBy: { select: { name: true, faculty: { select: { name: true } } } },
      sessions: {
        orderBy: { stage: "asc" },
        select: { id: true, stage: true, state: true, respondBy: true, meetUrl: true, rating: true, proposedSlotId: true, slot: { select: { startsAt: true, endsAt: true } } },
      },
    },
  });
  const calendar = await calendarStatus(mentor.id);
  const buyers = buyerRows
    .map((m) => ({
      mentoringId: m.id,
      status: m.status,
      messageDeadline: m.messageDeadline,
      buyerName: m.createdBy.name,
      buyerFaculty: m.createdBy.faculty?.name ?? null,
      competition: m.kegiatan?.title ?? null,
      buyerNote: m.buyerNote,
      buyerNoteUpdatedAt: m.buyerNoteUpdatedAt,
      sessions: m.sessions.map((s) => ({ ...s, meetUrl: s.meetUrl || null })),
    }))
    // Paket aktif di atas, riwayat di bawah.
    .sort((a, b) => Number(b.status === "ACTIVE") - Number(a.status === "ACTIVE"));
  const earned = await prisma.mentoringSession.findMany({
    where: { mentorId: mentor.id, state: { in: ["SELESAI", "HANGUS"] }, completedAt: { gte: period.start, lt: period.end } },
    select: { honor: true },
  });
  const payouts = await prisma.mentorPayout.findMany({
    where: { mentorId: mentor.id },
    orderBy: { periodStart: "desc" },
    take: 20,
    select: { id: true, periodStart: true, periodEnd: true, honorTotal: true, status: true, paidAt: true },
  });
  const ratedCount = mentor.ratingCount;

  return {
    ...toCard(mentor),
    tier: mentor.tier,
    reason: mentor.reason,
    weeklyQuota: mentor.weeklyQuota,
    paused: mentor.paused,
    cards: {
      sessionsThisWeek: { used: thisWeek, capacity: mentor.weeklyQuota },
      rating: { average: mentor.ratingAvg, count: ratedCount, label: ratedCount === 0 ? "Belum ada ulasan" : null },
      honorThisWeek: earned.reduce((sum, s) => sum + (s.honor ?? 0), 0),
      pendingRequests: { count: requests.length, oldestRespondBy: requests[0]?.respondBy ?? null },
    },
    requests: requests.map((r) => ({
      id: r.id,
      stage: r.stage,
      state: r.state,
      respondBy: r.respondBy,
      slot: r.slot,
      proposedSlotId: r.proposedSlotId,
      buyerName: r.mentoring.createdBy.name,
      buyerNote: r.mentoring.buyerNote,
      buyerNoteUpdatedAt: r.mentoring.buyerNoteUpdatedAt,
    })),
    schedule: schedule.map((s) => ({ id: s.id, stage: s.stage, slot: s.slot, buyerName: s.mentoring.createdBy.name })),
    buyers,
    calendar,
    topics: [
      { key: mentor.topic1Key, note: mentor.topic1Note },
      { key: mentor.topic2Key, note: mentor.topic2Note },
    ],
    competitions: mentor.competitions.map((c) => c.kegiatan),
    slots: mentor.slots.map((s) => ({ id: s.id, startsAt: s.startsAt, endsAt: s.endsAt, booked: Boolean(s.session) })),
    payouts,
    checklist: {
      weeklyQuota: mentor.weeklyQuota > 0,
      availability: mentor.slots.some((s) => s.startsAt > now && !s.session),
      topics: Boolean(mentor.topic1Key && mentor.topic2Key),
      competitions: mentor.competitions.length > 0,
    },
    // Link meeting diisi per sesi saat menerima (FR-80); link lama dari form hanya jadi cadangan.
    hasDefaultMeetUrl: Boolean(mentor.meetUrl),
    period,
  };
}

export async function setAvailability(userId: string, patch: { weeklyQuota?: number; paused?: boolean }) {
  const mentor = await mentorOf(userId);
  const updated = await prisma.mentor.update({
    where: { id: mentor.id },
    data: { weeklyQuota: patch.weeklyQuota, paused: patch.paused },
    select: { weeklyQuota: true, paused: true },
  });
  return updated;
}

// Perusahaan dan peran mentor; diubah mentor sendiri, nilai awalnya dari pengajuan saat ACC.
export async function setProfile(userId: string, patch: { company?: string | null; jobRole?: string | null }) {
  const mentor = await mentorOf(userId);
  return prisma.mentor.update({
    where: { id: mentor.id },
    data: { company: patch.company, jobRole: patch.jobRole },
    select: { company: true, jobRole: true },
  });
}

export async function setTopics(
  userId: string,
  topics: { topic1: { key: string; note?: string }; topic2: { key: string; note?: string } },
) {
  const mentor = await mentorOf(userId);
  const updated = await prisma.mentor.update({
    where: { id: mentor.id },
    data: {
      topic1Key: topics.topic1.key,
      topic1Note: topics.topic1.note ?? null,
      topic2Key: topics.topic2.key,
      topic2Note: topics.topic2.note ?? null,
    },
    select: { topic1Key: true, topic2Key: true },
  });
  return updated;
}

// FR-65: mentor mencentang lomba yang ia kuasai; daftar baru menggantikan yang lama.
export async function setCompetitions(userId: string, kegiatanIds: string[]) {
  const mentor = await mentorOf(userId);
  const unique = [...new Set(kegiatanIds)];
  const found = await prisma.kegiatan.count({ where: { id: { in: unique }, jenis: "LOMBA" } });
  if (found !== unique.length) throw badRequest("Input tidak valid", { kegiatanIds: "Ada lomba yang tidak ditemukan" });
  await prisma.$transaction([
    prisma.mentorCompetition.deleteMany({ where: { mentorId: mentor.id } }),
    prisma.mentorCompetition.createMany({ data: unique.map((kegiatanId) => ({ mentorId: mentor.id, kegiatanId })) }),
  ]);
  return { kegiatanIds: unique };
}

// Slot selalu 60 menit (FR-80). Jumlah slot yang dibuka dalam satu minggu dibatasi kuota mingguan (FR-73).
export async function addSlot(userId: string, startsAt: Date) {
  const mentor = await mentorOf(userId);
  const { start, end } = weekRange(startsAt);
  try {
    return await prisma.$transaction(async (tx) => {
      // Kunci mentor supaya dua pembukaan slot bersamaan tidak sama-sama lolos dari batas kuota.
      await tx.$queryRaw`SELECT id FROM "Mentor" WHERE id = ${mentor.id} FOR UPDATE`;
      const { weeklyQuota } = await tx.mentor.findUniqueOrThrow({ where: { id: mentor.id }, select: { weeklyQuota: true } });
      const opened = await tx.mentorSlot.count({ where: { mentorId: mentor.id, startsAt: { gte: start, lt: end } } });
      if (opened >= weeklyQuota) {
        throw conflict(`Slot minggu ini sudah penuh (${opened} dari kuota ${weeklyQuota}). Naikkan kuota untuk membuka slot lagi.`);
      }
      return tx.mentorSlot.create({
        data: { mentorId: mentor.id, startsAt, endsAt: new Date(startsAt.getTime() + SESSION_MS) },
        select: { id: true, startsAt: true, endsAt: true },
      });
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") throw conflict("Slot pada jam itu sudah ada");
    throw err;
  }
}

export async function removeSlot(userId: string, slotId: string) {
  const mentor = await mentorOf(userId);
  const slot = await prisma.mentorSlot.findFirst({ where: { id: slotId, mentorId: mentor.id }, select: { id: true, session: { select: { id: true } } } });
  if (!slot) throw notFound("Slot tidak ditemukan");
  if (slot.session) throw conflict("Slot sudah dipesan dan tidak bisa dihapus");
  await prisma.mentorSlot.delete({ where: { id: slot.id } });
}

// ---------- Pembelian paket (FR-25, FR-82) ----------

export async function purchase(buyerId: string, input: { mentorId: string; lobbyId?: string }) {
  await expireStale();
  return prisma.$transaction(async (tx) => {
    // Kunci pembeli supaya dua checkout bersamaan tidak lolos bersama (FR-82).
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${buyerId} FOR NO KEY UPDATE`;

    const active = await tx.mentoring.findFirst({
      where: { createdById: buyerId, status: { in: ["PENDING_PAYMENT", "ACTIVE"] } },
      select: { id: true, mentor: { select: { user: { select: { name: true } } } } },
    });
    if (active) {
      throw conflict(`Kamu masih punya Sesi Mentoring aktif bersama ${active.mentor.user.name}.`);
    }

    let kegiatanId: string | null = null;
    let lobbyId: string | null = null;
    if (input.lobbyId) {
      const lobby = await tx.lobby.findUnique({
        where: { id: input.lobbyId },
        select: { id: true, kegiatanId: true, members: { where: { userId: buyerId, status: "ACCEPTED" }, select: { id: true } } },
      });
      if (!lobby || lobby.members.length === 0) throw forbidden("Lomba konteks harus dari tim yang kamu ikuti");
      const taken = await tx.mentoring.findUnique({ where: { lobbyId: lobby.id }, select: { id: true } });
      if (taken) throw conflict("Tim ini sudah punya Sesi Mentoring untuk lomba ini");
      kegiatanId = lobby.kegiatanId;
      lobbyId = lobby.id;
    }

    const mentor = await tx.mentor.findFirst({ where: { id: input.mentorId, ...listedWhere(new Date()) }, select: { id: true, tier: true, paused: true, weeklyQuota: true } });
    if (!mentor) throw notFound("Mentor tidak ditemukan atau belum tampil");
    if (mentor.paused) throw conflict("Mentor sedang jeda dan tidak menerima permintaan baru");
    const used = (await usedInWeek([mentor.id], new Date())).get(mentor.id) ?? 0;
    if (used >= mentor.weeklyQuota) {
      throw conflict("Kuota minggu ini penuh. Pilih mentor lain di bidang yang sama atau minggu berikutnya.");
    }

    const price = priceFor(mentor);
    const coupon = await pickCoupon(tx, buyerId, new Date());
    const discount = coupon ? couponDiscount(price, coupon.amount) : 0;
    const amount = price - discount;

    const created = await tx.mentoring.create({
      data: { mentorId: mentor.id, tier: mentor.tier, price, createdById: buyerId, kegiatanId, lobbyId },
      select: { id: true, status: true, price: true, tier: true },
    });
    const orderId = `VA-${randomUUID()}`;
    const paymentUrl = `/pembayaran/simulasi?order=${orderId}`;
    const trx = await tx.transaction.create({
      data: { orderId, userId: buyerId, mentoringId: created.id, amount, discount, status: "PENDING", paymentUrl },
      select: { id: true },
    });
    // Kupon dipesan untuk transaksi ini; dilepas lagi bila pembayaran gagal atau kedaluwarsa.
    if (coupon) {
      await tx.mentoringCoupon.update({ where: { id: coupon.id }, data: { usedByTransactionId: trx.id } });
    }
    return { ...created, orderId, paymentUrl, discount, amount };
  });
}

// Kupon Champion yang masih bisa dipakai: milik pembeli, belum dipesan atau dipakai, dan belum kedaluwarsa (FR-72).
export function pickCoupon(db: Prisma.TransactionClient, userId: string, now: Date) {
  return db.mentoringCoupon.findFirst({
    where: { userId, usedAt: null, usedByTransactionId: null, expiresAt: { gt: now } },
    orderBy: { expiresAt: "asc" },
    select: { id: true, amount: true },
  });
}

// Potongan kupon dibatasi supaya harga tidak pernah nol; gratis hanya bisa lewat saldo Vallet (belum dibangun).
export function couponDiscount(price: number, couponAmount: number) {
  return Math.max(0, Math.min(couponAmount, price - 1));
}

// Admin mengaktifkan paket. Sementara pembayaran belum dibangun, ini jalur aktivasi satu-satunya.
export async function activatePackage(id: string) {
  const mentoring = await prisma.mentoring.findUnique({
    where: { id },
    select: { id: true, status: true, createdById: true, mentor: { select: { userId: true } } },
  });
  if (!mentoring) throw notFound("Paket tidak ditemukan");
  if (mentoring.status !== "PENDING_PAYMENT") throw conflict("Paket ini sudah aktif atau tidak berlaku");
  const now = new Date();
  const updated = await prisma.mentoring.update({
    where: { id },
    data: { status: "ACTIVE", activatedAt: now, messageDeadline: new Date(now.getTime() + MESSAGE_WINDOW_MS) },
    select: { id: true, status: true, messageDeadline: true },
  });
  await notify(prisma, [mentoring.createdById], "MENTORING_ACTIVE", "Sesi Mentoring aktif", "Pilih slot untuk sesi 1 dan sesi 2 sebelum batas waktunya.");
  await notify(prisma, [mentoring.mentor.userId], "MENTORING_PURCHASED", "Pembelian Sesi Mentoring baru", "Ada pembeli baru. Cek catatan dan permintaan sesinya di dashboard.");
  return updated;
}

// Paket milik pembeli: daftar dan detail (FR-83, FR-26).
const sessionView = (s: {
  id: string; stage: MentoringStage; state: string; respondBy: Date | null; meetUrl: string | null;
  rating: number | null; honor: number | null; proposedSlotId: string | null; slot: { startsAt: Date; endsAt: Date };
}) => ({
  id: s.id,
  stage: s.stage,
  state: s.state,
  slot: s.slot,
  respondBy: s.respondBy,
  proposedSlotId: s.proposedSlotId,
  // Link meeting hanya tampil setelah jadwal terkonfirmasi (FR-26).
  meetUrl: ["TERKONFIRMASI", "SELESAI", "HANGUS"].includes(s.state) ? s.meetUrl : null,
  rating: s.rating,
});

export async function myMentorings(buyerId: string) {
  await expireStale();
  const rows = await prisma.mentoring.findMany({
    where: { createdById: buyerId },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: {
      id: true, status: true, tier: true, price: true, messageDeadline: true, activatedAt: true,
      mentor: { select: { user: { select: { name: true } } } },
      sessions: { orderBy: { stage: "asc" }, select: { id: true, stage: true, state: true, respondBy: true, meetUrl: true, rating: true, honor: true, proposedSlotId: true, slot: { select: { startsAt: true, endsAt: true } } } },
    },
  });
  return rows.map(({ mentor, sessions, ...m }) => ({ ...m, mentorName: mentor.user.name, sessions: sessions.map(sessionView) }));
}

export async function getMentoring(id: string, userId: string, isAdmin: boolean) {
  await expireStale();
  const m = await prisma.mentoring.findUnique({
    where: { id },
    select: {
      id: true, status: true, tier: true, price: true, messageDeadline: true, activatedAt: true,
      buyerNote: true, buyerNoteUpdatedAt: true, createdById: true,
      mentor: { select: { id: true, userId: true, user: { select: { name: true } } } },
      sessions: { orderBy: { stage: "asc" }, select: { id: true, stage: true, state: true, respondBy: true, meetUrl: true, rating: true, honor: true, proposedSlotId: true, slot: { select: { startsAt: true, endsAt: true } } } },
    },
  });
  if (!m) throw notFound("Paket tidak ditemukan");
  if (!isAdmin && m.createdById !== userId) throw forbidden("Hanya pembeli yang bisa melihat paket ini");
  const { mentor, sessions, createdById: _buyer, ...rest } = m;
  return { ...rest, mentorName: mentor.user.name, sessions: sessions.map(sessionView) };
}

// FR-83: catatan untuk mentor, bisa diubah sampai sesi 2 selesai.
export async function setNote(mentoringId: string, buyerId: string, note: string) {
  const m = await prisma.mentoring.findUnique({
    where: { id: mentoringId },
    select: { createdById: true, status: true, mentor: { select: { userId: true } }, sessions: { select: { state: true } } },
  });
  if (!m) throw notFound("Paket tidak ditemukan");
  if (m.createdById !== buyerId) throw forbidden("Hanya pembeli yang bisa mengubah catatan");
  const done = m.sessions.filter((s) => s.state === "SELESAI" || s.state === "HANGUS").length;
  if (done >= 2) throw conflict("Catatan sudah dikunci karena kedua sesi sudah selesai");
  const updated = await prisma.mentoring.update({
    where: { id: mentoringId },
    data: { buyerNote: note, buyerNoteUpdatedAt: new Date() },
    select: { buyerNote: true, buyerNoteUpdatedAt: true },
  });
  await notify(prisma, [m.mentor.userId], "NOTE_UPDATED", "Catatan pembeli diubah", "Pembeli memperbarui catatannya untuk sesi.");
  return updated;
}

// ---------- Permintaan sesi (FR-80) ----------

export async function requestSession(mentoringId: string, buyerId: string, stage: MentoringStage, slotId: string) {
  await expireStale();
  return prisma.$transaction(async (tx) => {
    const m = await tx.mentoring.findUnique({
      where: { id: mentoringId },
      select: {
        id: true, status: true, createdById: true, messageDeadline: true,
        mentor: { select: { id: true, userId: true, weeklyQuota: true, paused: true } },
        sessions: { select: { stage: true, state: true } },
      },
    });
    if (!m) throw notFound("Paket tidak ditemukan");
    if (m.createdById !== buyerId) throw forbidden("Hanya pembeli yang bisa memesan sesi");
    if (m.status !== "ACTIVE") throw conflict("Paket belum aktif");
    if (m.messageDeadline && m.messageDeadline.getTime() < Date.now()) throw conflict("Batas memesan sesi sudah lewat");
    if (m.sessions.some((s) => s.stage === stage)) throw conflict("Sesi untuk tahap ini sudah diminta");
    if (stage === "REVIEW" && !m.sessions.some((s) => s.stage === "IDE")) {
      throw conflict("Pesan sesi 1 (ide) dulu sebelum sesi 2 (review)");
    }

    // Kunci mentor supaya dua permintaan bersamaan tidak melewati kapasitas minggu (FR-73).
    await tx.$queryRaw`SELECT id FROM "Mentor" WHERE id = ${m.mentor.id} FOR UPDATE`;
    if (m.mentor.paused) throw conflict("Mentor sedang jeda dan tidak menerima permintaan baru");

    const slot = await tx.mentorSlot.findUnique({ where: { id: slotId }, select: { id: true, mentorId: true, startsAt: true, session: { select: { id: true } } } });
    if (!slot || slot.mentorId !== m.mentor.id) throw badRequest("Input tidak valid", { slotId: "Slot tidak ditemukan" });
    if (slot.session) throw conflict("Slot ini sudah dipesan");
    if (slot.startsAt.getTime() <= Date.now()) throw badRequest("Input tidak valid", { slotId: "Slot sudah lewat" });

    const { start, end } = weekRange(slot.startsAt);
    const used = await tx.mentoringSession.count({ where: { mentorId: m.mentor.id, slot: { startsAt: { gte: start, lt: end } } } });
    if (used >= m.mentor.weeklyQuota) {
      throw conflict("Kuota minggu ini penuh. Pilih mentor lain di bidang yang sama atau minggu berikutnya.");
    }

    const created = await tx.mentoringSession.create({
      data: { mentoringId, stage, slotId, mentorId: m.mentor.id, bookedById: buyerId, state: "MENUNGGU_MENTOR", respondBy: new Date(Date.now() + RESPONSE_MS) },
      select: { id: true, stage: true, state: true, respondBy: true },
    });
    await notify(tx, [m.mentor.userId], "SESSION_REQUEST", "Permintaan sesi baru", "Ada permintaan sesi baru. Kamu punya waktu 24 jam untuk merespons.");
    return created;
  });
}

async function sessionForMentor(sessionId: string, mentorUserId: string) {
  const s = await prisma.mentoringSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true, state: true, stage: true, slotId: true, proposedSlotId: true, respondBy: true, mentorId: true,
      slot: { select: { startsAt: true, endsAt: true } },
      mentor: { select: { userId: true, meetUrl: true } },
      mentoring: { select: { id: true, price: true, createdById: true } },
    },
  });
  if (!s) throw notFound("Sesi tidak ditemukan");
  if (s.mentor.userId !== mentorUserId) throw forbidden("Hanya mentor sesi ini yang bisa merespons");
  return s;
}

export async function acceptSession(sessionId: string, mentorUserId: string, meetUrl?: string) {
  const s = await sessionForMentor(sessionId, mentorUserId);
  if (s.state !== "MENUNGGU_MENTOR") throw conflict("Permintaan ini sudah tidak menunggu respons");
  if (s.respondBy && s.respondBy.getTime() < Date.now()) {
    await expireStale();
    throw conflict("Permintaan sudah kedaluwarsa");
  }
  const updated = await prisma.mentoringSession.update({
    where: { id: sessionId },
    data: { state: "TERKONFIRMASI", respondBy: null, meetUrl: meetUrl ?? s.mentor.meetUrl },
    select: { id: true, state: true, meetUrl: true },
  });
  await notify(prisma, [s.mentoring.createdById], "SESSION_ACCEPTED", "Sesi terkonfirmasi", "Mentor menerima permintaan sesimu. Jadwal tetap, link meeting sudah tersedia.");
  return updated;
}

// Mentor mengisi atau mengganti link meeting sesi yang sudah terkonfirmasi (FR-26, FR-84).
export async function setSessionMeetUrl(sessionId: string, mentorUserId: string, meetUrl: string) {
  const s = await sessionForMentor(sessionId, mentorUserId);
  if (s.state !== "TERKONFIRMASI") throw conflict("Link meeting hanya bisa diubah untuk sesi yang terkonfirmasi");
  if (s.slot.endsAt.getTime() <= Date.now()) throw conflict("Sesi sudah lewat");
  await dropSessionEvent(sessionId);
  const updated = await prisma.mentoringSession.update({
    where: { id: sessionId },
    data: { meetUrl },
    select: { id: true, state: true, meetUrl: true },
  });
  await notify(prisma, [s.mentoring.createdById], "SESSION_MEET_URL", "Link meeting diperbarui", "Mentor memperbarui link meeting sesimu. Cek di halaman Sesi Mentoring.");
  return updated;
}

// Mentor mengusulkan waktu lain dari slotnya yang kosong. Pembeli menerima atau menolak.
export async function proposeSession(sessionId: string, mentorUserId: string, proposedSlotId: string) {
  const s = await sessionForMentor(sessionId, mentorUserId);
  if (s.state !== "MENUNGGU_MENTOR") throw conflict("Permintaan ini sudah tidak menunggu respons");
  if (proposedSlotId === s.slotId) throw badRequest("Input tidak valid", { slotId: "Pilih waktu yang berbeda" });
  const slot = await prisma.mentorSlot.findUnique({ where: { id: proposedSlotId }, select: { mentorId: true, startsAt: true, session: { select: { id: true } } } });
  if (!slot || slot.mentorId !== s.mentorId) throw badRequest("Input tidak valid", { slotId: "Slot tidak ditemukan" });
  if (slot.session) throw conflict("Slot itu sudah dipesan");
  if (slot.startsAt.getTime() <= Date.now()) throw badRequest("Input tidak valid", { slotId: "Slot sudah lewat" });
  const updated = await prisma.mentoringSession.update({
    where: { id: sessionId },
    data: { state: "USULAN_WAKTU", proposedSlotId, respondBy: new Date(Date.now() + RESPONSE_MS) },
    select: { id: true, state: true, proposedSlotId: true, respondBy: true },
  });
  await notify(prisma, [s.mentoring.createdById], "SESSION_PROPOSAL", "Mentor mengusulkan waktu lain", "Terima atau tolak usulan waktu dari mentor.");
  return updated;
}

// Pembeli menerima atau menolak usulan waktu.
export async function respondProposal(sessionId: string, buyerId: string, accept: boolean) {
  const s = await prisma.mentoringSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true, state: true, proposedSlotId: true, respondBy: true,
      mentoring: { select: { createdById: true } }, mentor: { select: { userId: true } },
    },
  });
  if (!s) throw notFound("Sesi tidak ditemukan");
  if (s.mentoring.createdById !== buyerId) throw forbidden("Hanya pembeli yang bisa menanggapi usulan");
  if (s.state !== "USULAN_WAKTU" || !s.proposedSlotId) throw conflict("Tidak ada usulan waktu untuk sesi ini");
  if (s.respondBy && s.respondBy.getTime() < Date.now()) {
    await expireStale();
    throw conflict("Usulan sudah kedaluwarsa");
  }
  if (!accept) {
    await prisma.mentoringSession.delete({ where: { id: sessionId } });
    await notify(prisma, [s.mentor.userId], "SESSION_PROPOSAL_REJECTED", "Usulan waktu ditolak", "Pembeli memilih waktu lain. Slot itu kembali kosong.");
    return { id: sessionId, state: "DIHAPUS" as const };
  }
  const slot = await prisma.mentorSlot.findUnique({ where: { id: s.proposedSlotId }, select: { session: { select: { id: true } } } });
  if (!slot || slot.session) throw conflict("Slot usulan sudah tidak tersedia");
  const updated = await prisma.mentoringSession.update({
    where: { id: sessionId },
    data: { slotId: s.proposedSlotId, proposedSlotId: null, state: "TERKONFIRMASI", respondBy: null },
    select: { id: true, state: true, slotId: true },
  });
  await notify(prisma, [s.mentor.userId], "SESSION_PROPOSAL_ACCEPTED", "Usulan waktu diterima", "Pembeli menerima usulan waktumu. Jadwal sudah terkonfirmasi.");
  return updated;
}

// Pembeli boleh menarik permintaan sebelum terkonfirmasi (FR-80: setelah itu jadwal tetap).
export async function withdrawSession(sessionId: string, buyerId: string) {
  const s = await prisma.mentoringSession.findUnique({
    where: { id: sessionId },
    select: { id: true, state: true, mentoring: { select: { createdById: true } }, mentor: { select: { userId: true } } },
  });
  if (!s) throw notFound("Sesi tidak ditemukan");
  if (s.mentoring.createdById !== buyerId) throw forbidden("Hanya pembeli yang bisa menarik permintaan");
  if (s.state === "TERKONFIRMASI") throw conflict("Jadwal sudah terkonfirmasi dan tidak bisa diubah");
  if (s.state !== "MENUNGGU_MENTOR" && s.state !== "USULAN_WAKTU") throw conflict("Sesi ini sudah selesai");
  await prisma.mentoringSession.delete({ where: { id: sessionId } });
  await notify(prisma, [s.mentor.userId], "SESSION_WITHDRAWN", "Permintaan sesi ditarik", "Pembeli menarik permintaan sesinya.");
}

// Mentor membatalkan sesi: jatah sesi kembali ke pembeli (FR-80).
export async function mentorCancel(sessionId: string, mentorUserId: string, reason?: string) {
  const s = await sessionForMentor(sessionId, mentorUserId);
  if (s.state === "SELESAI" || s.state === "HANGUS") throw conflict("Sesi sudah selesai");
  await dropSessionEvent(sessionId);
  await prisma.mentoringSession.delete({ where: { id: sessionId } });
  const note = reason?.trim();
  await notify(
    prisma,
    [s.mentoring.createdById],
    "SESSION_CANCELED_BY_MENTOR",
    "Sesi dibatalkan mentor",
    `Mentor membatalkan sesi. Kamu bisa memilih slot lain.${note ? ` Alasan mentor: ${note}` : ""}`,
  );
}

// Mentor menandai sesi selesai, atau pembeli tidak hadir. Honor tetap dihitung (FR-32, FR-67).
export async function completeSession(sessionId: string, mentorUserId: string, attended: boolean) {
  const s = await sessionForMentor(sessionId, mentorUserId);
  if (s.state !== "TERKONFIRMASI") throw conflict("Hanya sesi yang terkonfirmasi yang bisa ditandai selesai");
  if (s.slot.endsAt.getTime() > Date.now()) throw conflict("Sesi belum selesai");
  const now = new Date();
  const updated = await prisma.mentoringSession.update({
    where: { id: sessionId },
    data: { state: attended ? "SELESAI" : "HANGUS", completedAt: now, honor: honorPerSession(s.mentoring.price) },
    select: { id: true, state: true, honor: true, mentoringId: true },
  });
  const sessions = await prisma.mentoringSession.findMany({ where: { mentoringId: s.mentoring.id }, select: { state: true } });
  if (sessions.length === 2 && sessions.every((x) => x.state === "SELESAI" || x.state === "HANGUS")) {
    await prisma.mentoring.update({ where: { id: s.mentoring.id }, data: { status: "COMPLETED" } });
  }
  await notify(prisma, [s.mentoring.createdById], "SESSION_COMPLETED", "Sesi selesai", "Mentor menandai sesi ini selesai. Beri ulasan untuk mentormu.");
  return updated;
}

// FR-27: ulasan sekali per sesi, setelah sesi selesai.
export async function reviewSession(sessionId: string, buyerId: string, rating: number, review?: string) {
  const s = await prisma.mentoringSession.findUnique({
    where: { id: sessionId },
    select: { id: true, state: true, rating: true, mentorId: true, mentoring: { select: { createdById: true } } },
  });
  if (!s) throw notFound("Sesi tidak ditemukan");
  if (s.mentoring.createdById !== buyerId) throw forbidden("Hanya pembeli yang bisa memberi ulasan");
  if (s.state !== "SELESAI") throw conflict("Ulasan hanya bisa diberikan setelah sesi selesai");
  if (s.rating !== null) throw conflict("Sesi ini sudah diulas");
  await prisma.mentoringSession.update({ where: { id: sessionId }, data: { rating, review: review ?? null, reviewedAt: new Date() } });
  const agg = await prisma.mentoringSession.aggregate({ where: { mentorId: s.mentorId, rating: { not: null } }, _avg: { rating: true }, _count: { rating: true } });
  await prisma.mentor.update({ where: { id: s.mentorId }, data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count.rating } });
  return { id: sessionId, rating };
}

// Sesi Saya: sesi dari paket yang saya beli (FR-26).
export async function mySessions(buyerId: string) {
  await expireStale();
  const rows = await prisma.mentoringSession.findMany({
    where: { mentoring: { createdById: buyerId } },
    orderBy: [{ slot: { startsAt: "asc" } }, { id: "asc" }],
    select: {
      id: true, stage: true, state: true, respondBy: true, meetUrl: true, rating: true, honor: true, proposedSlotId: true,
      slot: { select: { startsAt: true, endsAt: true } },
      mentor: { select: { user: { select: { name: true } } } },
    },
  });
  return rows.map((r) => ({ ...sessionView(r), mentorName: r.mentor.user.name }));
}

// ---------- Honor mingguan (FR-67) ----------

// Sesi yang sudah selesai dan belum masuk rekap dikelompokkan per mentor dan periode (Jumat-Kamis).
export async function ensurePayouts(now = new Date()) {
  const current = payoutPeriod(now);
  const pending = await prisma.mentoringSession.findMany({
    where: { state: { in: ["SELESAI", "HANGUS"] }, payoutId: null, completedAt: { lt: current.start } },
    select: { id: true, mentorId: true, honor: true, completedAt: true, mentoring: { select: { price: true } } },
  });
  const groups = new Map<string, { mentorId: string; start: Date; end: Date; ids: string[]; gross: number; honor: number }>();
  for (const s of pending) {
    if (!s.completedAt) continue;
    const p = payoutPeriod(s.completedAt);
    const key = `${s.mentorId}|${p.start.toISOString()}`;
    const g = groups.get(key) ?? { mentorId: s.mentorId, start: p.start, end: p.end, ids: [], gross: 0, honor: 0 };
    g.ids.push(s.id);
    g.gross += Math.round(s.mentoring.price / 2);
    g.honor += s.honor ?? 0;
    groups.set(key, g);
  }
  for (const g of groups.values()) {
    const payout = await prisma.mentorPayout.upsert({
      where: { mentorId_periodStart: { mentorId: g.mentorId, periodStart: g.start } },
      update: {},
      create: { mentorId: g.mentorId, periodStart: g.start, periodEnd: g.end, gross: g.gross, platformFee: g.gross - g.honor, honorTotal: g.honor },
      select: { id: true },
    });
    await prisma.mentoringSession.updateMany({ where: { id: { in: g.ids } }, data: { payoutId: payout.id } });
  }
}

export async function listPayouts(status?: "BELUM_DIBAYAR" | "SUDAH_DIBAYAR") {
  await ensurePayouts();
  const rows = await prisma.mentorPayout.findMany({
    where: status ? { status } : {},
    orderBy: [{ periodStart: "desc" }, { id: "asc" }],
    select: {
      id: true, periodStart: true, periodEnd: true, gross: true, platformFee: true, honorTotal: true, status: true, paidAt: true,
      mentor: { select: { id: true, tier: true, user: { select: { name: true } } } },
      _count: { select: { sessions: true } },
    },
  });
  return rows.map(({ mentor, _count, ...r }) => ({
    ...r,
    mentorId: mentor.id,
    mentorName: mentor.user.name,
    mentorTier: mentor.tier,
    sessionCount: _count.sessions,
  }));
}

export async function markPayoutPaid(id: string) {
  const p = await prisma.mentorPayout.findUnique({ where: { id }, select: { id: true, status: true, mentor: { select: { userId: true } } } });
  if (!p) throw notFound("Rekap tidak ditemukan");
  if (p.status === "SUDAH_DIBAYAR") throw conflict("Rekap ini sudah ditandai dibayar");
  const updated = await prisma.mentorPayout.update({ where: { id }, data: { status: "SUDAH_DIBAYAR", paidAt: new Date() }, select: { id: true, status: true, paidAt: true } });
  await notify(prisma, [p.mentor.userId], "HONOR_PAID", "Honor sudah ditransfer", "Rekap honor mingguanmu sudah ditandai dibayar.");
  return updated;
}

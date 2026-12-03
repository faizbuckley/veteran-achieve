// Mentoring Lomba: direktori mentor, paket per tim, booking sesi dengan kuota mingguan, ulasan,
// dan honor (FR-24 sampai FR-28, FR-65 sampai FR-67, FR-73). Pembayaran belum dibangun:
// paket diaktifkan admin lewat POST /admin/mentorings/:id/activate.
import { type MentorTier, type Prisma, type MentoringStage } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { notify } from "./notify.js";

// Harga per tim per lomba mengikuti tier mentor (FR-66). Veteran memakai batas bawah rentang.
export const TIER_PRICE: Record<MentorTier, number> = {
  BUDDY: 50_000,
  ACE: 75_000,
  VETERAN: 110_000,
};

// Honor mentor 80% dari harga paket, dibagi dua sesi (FR-67).
export const honorPerSession = (price: number) => Math.round((price * 0.8) / 2);

// FR-71: tier Veteran memilih harga sendiri dalam rentang; belum diisi memakai batas bawah.
export const VETERAN_MIN = 110_000;
export const VETERAN_MAX = 120_000;
export const priceFor = (m: { tier: MentorTier; veteranPrice: number | null }) =>
  m.tier === "VETERAN" ? (m.veteranPrice ?? VETERAN_MIN) : TIER_PRICE[m.tier];

const HOUR = 3_600_000;
const JAKARTA_OFFSET = 7 * HOUR;

// Minggu kalender Senin sampai Minggu, dihitung menurut waktu Jakarta (FR-73).
export function weekRange(at: Date) {
  const local = new Date(at.getTime() + JAKARTA_OFFSET);
  const daysSinceMonday = (local.getUTCDay() + 6) % 7;
  const mondayLocal = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - daysSinceMonday);
  const start = new Date(mondayLocal - JAKARTA_OFFSET);
  return { start, end: new Date(start.getTime() + 7 * 24 * HOUR) };
}

const mentorView = (m: { id: string; tier: MentorTier; veteranPrice: number | null; weeklyQuota: number; expertise: string[]; bio: string; ratingAvg: number; ratingCount: number; user: { name: string; avatarUrl: string | null } }) => ({
  id: m.id,
  name: m.user.name,
  avatarUrl: m.user.avatarUrl,
  tier: m.tier,
  price: priceFor(m),
  weeklyQuota: m.weeklyQuota,
  expertise: m.expertise,
  bio: m.bio,
  ratingAvg: m.ratingAvg,
  ratingCount: m.ratingCount,
});

const mentorSelect = {
  id: true, tier: true, veteranPrice: true, weeklyQuota: true, expertise: true, bio: true, ratingAvg: true, ratingCount: true,
  user: { select: { name: true, avatarUrl: true } },
} satisfies Prisma.MentorSelect;

export async function listMentors(query: { kegiatanId?: string; page: number; limit: number }) {
  const where: Prisma.MentorWhereInput = {
    active: true,
    ...(query.kegiatanId && { competitions: { some: { kegiatanId: query.kegiatanId } } }),
  };
  const [total, rows] = await Promise.all([
    prisma.mentor.count({ where }),
    prisma.mentor.findMany({
      where,
      orderBy: [{ ratingAvg: "desc" }, { id: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: mentorSelect,
    }),
  ]);
  return {
    data: rows.map(mentorView),
    meta: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) },
  };
}

export async function getMentor(id: string) {
  const mentor = await prisma.mentor.findFirst({
    where: { id, active: true },
    select: {
      ...mentorSelect,
      competitions: { select: { kegiatan: { select: { id: true, title: true, deadline: true } } } },
      slots: {
        where: { startsAt: { gt: new Date() }, session: null },
        orderBy: { startsAt: "asc" },
        take: 50,
        select: { id: true, startsAt: true, endsAt: true },
      },
    },
  });
  if (!mentor) throw notFound("Mentor tidak ditemukan");
  const { competitions, slots, ...rest } = mentor;
  return {
    ...mentorView(rest),
    competitions: competitions.map((c) => c.kegiatan),
    freeSlots: slots,
  };
}

// Mentor yang sedang login; dipakai dashboard mentor.
export async function ownMentor(userId: string) {
  const mentor = await prisma.mentor.findUnique({
    where: { userId },
    select: {
      ...mentorSelect,
      competitions: { select: { kegiatan: { select: { id: true, title: true, deadline: true } } } },
      slots: { orderBy: { startsAt: "asc" }, select: { id: true, startsAt: true, endsAt: true, session: { select: { id: true } } } },
    },
  });
  if (!mentor) throw notFound("Akun ini belum terdaftar sebagai mentor");
  const { competitions, slots, ...rest } = mentor;
  const { start, end } = weekRange(new Date());
  const usedThisWeek = await prisma.mentoringSession.count({
    where: { mentorId: mentor.id, status: "BOOKED", slot: { startsAt: { gte: start, lt: end } } },
  });
  return {
    ...mentorView(rest),
    usedThisWeek,
    competitions: competitions.map((c) => c.kegiatan),
    slots: slots.map((s) => ({ id: s.id, startsAt: s.startsAt, endsAt: s.endsAt, booked: Boolean(s.session) })),
  };
}

// FR-65: mentor mencentang lomba yang bersedia dibimbing; daftar baru menggantikan yang lama.
export async function setCompetitions(userId: string, kegiatanIds: string[]) {
  const mentor = await prisma.mentor.findUnique({ where: { userId }, select: { id: true } });
  if (!mentor) throw notFound("Akun ini belum terdaftar sebagai mentor");
  const unique = [...new Set(kegiatanIds)];
  const found = await prisma.kegiatan.count({ where: { id: { in: unique }, jenis: "LOMBA" } });
  if (found !== unique.length) {
    throw badRequest("Input tidak valid", { kegiatanIds: "Ada lomba yang tidak ditemukan" });
  }
  await prisma.$transaction([
    prisma.mentorCompetition.deleteMany({ where: { mentorId: mentor.id } }),
    prisma.mentorCompetition.createMany({ data: unique.map((kegiatanId) => ({ mentorId: mentor.id, kegiatanId })) }),
  ]);
  return { kegiatanIds: unique };
}

export async function addSlot(userId: string, startsAt: Date, endsAt: Date) {
  const mentor = await prisma.mentor.findUnique({ where: { userId }, select: { id: true } });
  if (!mentor) throw notFound("Akun ini belum terdaftar sebagai mentor");
  try {
    return await prisma.mentorSlot.create({
      data: { mentorId: mentor.id, startsAt, endsAt },
      select: { id: true, startsAt: true, endsAt: true },
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") throw conflict("Slot pada jam itu sudah ada");
    throw err;
  }
}

export async function removeSlot(userId: string, slotId: string) {
  const mentor = await prisma.mentor.findUnique({ where: { userId }, select: { id: true } });
  if (!mentor) throw notFound("Akun ini belum terdaftar sebagai mentor");
  const slot = await prisma.mentorSlot.findFirst({
    where: { id: slotId, mentorId: mentor.id },
    select: { id: true, session: { select: { id: true } } },
  });
  if (!slot) throw notFound("Slot tidak ditemukan");
  if (slot.session) throw conflict("Slot sudah dibooking dan tidak bisa dihapus");
  await prisma.mentorSlot.delete({ where: { id: slot.id } });
}

// Paket Mentoring Lomba untuk tim terkunci (FR-25). Dibuat menunggu pembayaran.
export async function purchase(lobbyId: string, hostId: string, mentorId: string) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Lobby" WHERE id = ${lobbyId} FOR UPDATE`;
    const lobby = await tx.lobby.findUnique({ where: { id: lobbyId }, select: { id: true, hostId: true, status: true, kegiatanId: true } });
    if (!lobby) throw notFound("Lobby tidak ditemukan");
    if (lobby.status !== "LOCKED") throw conflict("Tim belum terkunci. Paket mentoring tersedia setelah terkunci");
    if (lobby.hostId !== hostId) throw forbidden("Hanya host yang bisa membeli paket mentoring");

    const mentor = await tx.mentor.findFirst({ where: { id: mentorId, active: true }, select: { id: true, tier: true, veteranPrice: true } });
    if (!mentor) throw notFound("Mentor tidak ditemukan");
    const offers = await tx.mentorCompetition.findFirst({
      where: { mentorId, kegiatanId: lobby.kegiatanId },
      select: { id: true },
    });
    if (!offers) throw badRequest("Input tidak valid", { mentorId: "Mentor ini belum bersedia membimbing lomba ini" });

    const existing = await tx.mentoring.findUnique({ where: { lobbyId }, select: { id: true } });
    if (existing) throw conflict("Tim ini sudah punya paket mentoring untuk lomba ini");

    return tx.mentoring.create({
      data: {
        lobbyId,
        kegiatanId: lobby.kegiatanId,
        mentorId,
        tier: mentor.tier,
        price: priceFor(mentor),
        createdById: hostId,
      },
      select: { id: true, status: true, price: true, tier: true },
    });
  });
}

// Admin mengaktifkan paket. Sementara pembayaran belum dibangun, ini satu-satunya jalan aktif.
export async function activatePackage(id: string) {
  const mentoring = await prisma.mentoring.findUnique({
    where: { id },
    select: { id: true, status: true, lobby: { select: { hostId: true } } },
  });
  if (!mentoring) throw notFound("Paket tidak ditemukan");
  if (mentoring.status !== "PENDING_PAYMENT") throw conflict("Paket ini sudah aktif atau tidak berlaku");
  const updated = await prisma.mentoring.update({
    where: { id },
    data: { status: "ACTIVE", activatedAt: new Date() },
    select: { id: true, status: true },
  });
  await notify(prisma, [mentoring.lobby.hostId], "MENTORING_ACTIVE", "Paket mentoring aktif", "Tim kamu sudah bisa memesan sesi bimbingan.");
  return updated;
}

// Detail paket untuk tim: sesi yang sudah dipesan dan link meeting setelah booking (FR-26).
export async function teamMentoring(lobbyId: string, userId: string, isAdmin: boolean) {
  const mentoring = await prisma.mentoring.findUnique({
    where: { lobbyId },
    select: {
      id: true, status: true, tier: true, price: true, activatedAt: true,
      mentor: { select: { meetUrl: true, user: { select: { name: true } } } },
      lobby: { select: { members: { where: { userId, status: "ACCEPTED" }, select: { id: true } } } },
      sessions: {
        orderBy: { stage: "asc" },
        select: { id: true, stage: true, status: true, rating: true, slot: { select: { startsAt: true, endsAt: true } } },
      },
    },
  });
  if (!mentoring) throw notFound("Tim ini belum punya paket mentoring");
  if (!isAdmin && mentoring.lobby.members.length === 0) throw forbidden("Hanya anggota tim yang bisa melihat paket ini");
  const { lobby: _lobby, mentor, ...rest } = mentoring;
  return { ...rest, mentorName: mentor.user.name, meetUrl: mentor.meetUrl };
}

// Booking sesi: tahap IDE atau REVIEW, dengan kuota mingguan mentor (FR-25, FR-73).
export async function bookSession(mentoringId: string, userId: string, stage: MentoringStage, slotId: string) {
  return prisma.$transaction(async (tx) => {
    const mentoring = await tx.mentoring.findUnique({
      where: { id: mentoringId },
      select: {
        id: true, status: true, mentorId: true,
        lobby: { select: { teamName: true, members: { where: { userId, status: "ACCEPTED" }, select: { id: true } } } },
      },
    });
    if (!mentoring) throw notFound("Paket tidak ditemukan");
    if (mentoring.lobby.members.length === 0) throw forbidden("Hanya anggota tim yang bisa memesan sesi");
    if (mentoring.status !== "ACTIVE") throw conflict("Paket belum aktif");

    // Kunci mentor supaya dua booking bersamaan tidak melewati kuota.
    await tx.$queryRaw`SELECT id FROM "Mentor" WHERE id = ${mentoring.mentorId} FOR UPDATE`;
    const mentor = await tx.mentor.findUniqueOrThrow({ where: { id: mentoring.mentorId }, select: { weeklyQuota: true, userId: true } });

    const slot = await tx.mentorSlot.findUnique({ where: { id: slotId }, select: { id: true, mentorId: true, startsAt: true, endsAt: true, session: { select: { id: true } } } });
    if (!slot || slot.mentorId !== mentoring.mentorId) throw badRequest("Input tidak valid", { slotId: "Slot tidak ditemukan" });
    if (slot.session) throw conflict("Slot ini sudah dibooking");
    if (slot.startsAt.getTime() <= Date.now()) throw badRequest("Input tidak valid", { slotId: "Slot sudah lewat" });

    const sameStage = await tx.mentoringSession.findUnique({
      where: { mentoringId_stage: { mentoringId, stage } },
      select: { id: true },
    });
    if (sameStage) throw conflict("Sesi untuk tahap ini sudah dibooking");

    const { start, end } = weekRange(slot.startsAt);
    const used = await tx.mentoringSession.count({
      where: { mentorId: mentoring.mentorId, status: "BOOKED", slot: { startsAt: { gte: start, lt: end } } },
    });
    if (used >= mentor.weeklyQuota) {
      throw conflict("Kuota minggu ini penuh. Pilih mentor lain di bidang yang sama atau minggu berikutnya.");
    }

    const created = await tx.mentoringSession.create({
      data: { mentoringId, stage, slotId, mentorId: mentoring.mentorId, bookedById: userId },
      select: { id: true, stage: true, status: true },
    });
    await notify(tx, [mentor.userId], "SESSION_BOOKED", "Sesi baru dibooking", `Tim ${mentoring.lobby.teamName} memesan sesi tahap ${stage === "IDE" ? "ide" : "review"}.`);
    return created;
  });
}

// Sesi Saya: sesi milik tim tempat pengguna menjadi anggota, dengan link meeting (FR-26).
export async function mySessions(userId: string) {
  const rows = await prisma.mentoringSession.findMany({
    where: { mentoring: { lobby: { members: { some: { userId, status: "ACCEPTED" } } } } },
    orderBy: [{ slot: { startsAt: "asc" } }, { id: "asc" }],
    select: {
      id: true, stage: true, status: true, rating: true, reviewedAt: true,
      slot: { select: { startsAt: true, endsAt: true } },
      mentor: { select: { meetUrl: true, user: { select: { name: true } } } },
      mentoring: { select: { lobby: { select: { teamName: true } } } },
    },
  });
  return rows.map(({ mentor, mentoring, ...s }) => ({
    ...s,
    mentorName: mentor.user.name,
    meetUrl: mentor.meetUrl,
    teamName: mentoring.lobby.teamName,
  }));
}

// FR-27: ulasan sekali per sesi, setelah jadwal lewat. Rating mentor dihitung ulang.
export async function reviewSession(sessionId: string, userId: string, rating: number, review: string | undefined) {
  const session = await prisma.mentoringSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true, rating: true, mentorId: true, slot: { select: { endsAt: true } },
      mentoring: { select: { lobby: { select: { members: { where: { userId, status: "ACCEPTED" }, select: { id: true } } } } } },
    },
  });
  if (!session) throw notFound("Sesi tidak ditemukan");
  if (session.mentoring.lobby.members.length === 0) throw forbidden("Hanya anggota tim yang bisa memberi ulasan");
  if (session.slot.endsAt.getTime() > Date.now()) throw conflict("Sesi belum selesai");
  if (session.rating !== null) throw conflict("Sesi ini sudah diulas");

  await prisma.mentoringSession.update({
    where: { id: sessionId },
    data: { rating, review: review ?? null, reviewedAt: new Date() },
  });
  const agg = await prisma.mentoringSession.aggregate({
    where: { mentorId: session.mentorId, rating: { not: null } },
    _avg: { rating: true },
    _count: { rating: true },
  });
  await prisma.mentor.update({
    where: { id: session.mentorId },
    data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count.rating },
  });
  return { id: sessionId, rating };
}

// FR-67: honor per sesi yang sudah selesai, dan penandaan sudah dibayar.
export async function honorList() {
  const now = new Date();
  const rows = await prisma.mentoringSession.findMany({
    where: { slot: { endsAt: { lt: now } } },
    orderBy: [{ slot: { endsAt: "desc" } }, { id: "asc" }],
    select: {
      id: true, stage: true, honorPaidAt: true,
      slot: { select: { startsAt: true, endsAt: true } },
      mentor: { select: { user: { select: { name: true } } } },
      mentoring: { select: { price: true, lobby: { select: { teamName: true } } } },
    },
  });
  return rows.map(({ mentor, mentoring, ...s }) => ({
    ...s,
    mentorName: mentor.user.name,
    teamName: mentoring.lobby.teamName,
    honor: honorPerSession(mentoring.price),
  }));
}

export async function markHonorPaid(sessionId: string) {
  const session = await prisma.mentoringSession.findUnique({
    where: { id: sessionId },
    select: { id: true, honorPaidAt: true, slot: { select: { endsAt: true } } },
  });
  if (!session) throw notFound("Sesi tidak ditemukan");
  if (session.slot.endsAt.getTime() > Date.now()) throw conflict("Sesi belum selesai");
  if (session.honorPaidAt) throw conflict("Honor sudah ditandai dibayar");
  const updated = await prisma.mentoringSession.update({
    where: { id: sessionId },
    data: { honorPaidAt: new Date() },
    select: { id: true, honorPaidAt: true },
  });
  return updated;
}

// FR-71: mentor Veteran mengatur harganya sendiri dalam rentang.
export async function setVeteranPrice(userId: string, price: number) {
  const mentor = await prisma.mentor.findUnique({ where: { userId }, select: { id: true, tier: true } });
  if (!mentor) throw notFound("Akun ini belum terdaftar sebagai mentor");
  if (mentor.tier !== "VETERAN") throw conflict("Harga hanya bisa diatur oleh mentor tier Veteran");
  if (price < VETERAN_MIN || price > VETERAN_MAX) {
    throw badRequest("Input tidak valid", { price: `Harus antara ${VETERAN_MIN} dan ${VETERAN_MAX}` });
  }
  await prisma.mentor.update({ where: { id: mentor.id }, data: { veteranPrice: price } });
  return { price };
}

// FR-28: pembatalan oleh tim atau mentor sebelum jadwal. Slot kembali kosong dan kuota pulih.
export async function cancelSession(sessionId: string, userId: string) {
  const session = await prisma.mentoringSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      slot: { select: { startsAt: true } },
      mentor: { select: { userId: true } },
      mentoring: { select: { lobby: { select: { members: { where: { status: "ACCEPTED" }, select: { userId: true } } } } } },
    },
  });
  if (!session) throw notFound("Sesi tidak ditemukan");
  const teamIds = session.mentoring.lobby.members.map((m) => m.userId);
  const isMentor = session.mentor.userId === userId;
  if (!isMentor && !teamIds.includes(userId)) {
    throw forbidden("Hanya tim atau mentor sesi ini yang bisa membatalkan");
  }
  if (session.slot.startsAt.getTime() <= Date.now()) throw conflict("Sesi sudah dimulai dan tidak bisa dibatalkan");

  await prisma.mentoringSession.delete({ where: { id: sessionId } });
  if (isMentor) {
    await notify(prisma, teamIds, "SESSION_CANCELED", "Sesi dibatalkan mentor", "Mentor membatalkan sesi bimbingan. Silakan pesan jadwal lain.");
  } else {
    await notify(prisma, [session.mentor.userId], "SESSION_CANCELED", "Sesi dibatalkan tim", "Tim membatalkan sesi bimbingan.");
  }
}

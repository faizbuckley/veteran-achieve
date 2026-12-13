// Halaman mentor di luar dashboard: permintaan, riwayat, honor, lomba yang dibimbing, dan profil
// (FR-65, FR-67, FR-73, FR-80, FR-84). Semua fungsi hanya membaca atau mengubah data mentor pemilik akun.
import { prisma } from "../lib/prisma.js";
import { badRequest, conflict, notFound } from "../lib/errors.js";
import { ensurePayouts, expireStale, honorPerSession, payoutPeriod, priceFor } from "./mentoring.js";

async function mentorIdOf(userId: string) {
  const mentor = await prisma.mentor.findUnique({ where: { userId }, select: { id: true } });
  if (!mentor) throw notFound("Akun ini belum terdaftar sebagai mentor");
  return mentor.id;
}

// Nama tim dan lomba untuk satu paket. Paket tanpa lobby memakai nama pembeli.
const contextSelect = {
  buyerNote: true,
  buyerNoteUpdatedAt: true,
  createdBy: { select: { name: true, faculty: { select: { code: true, name: true } } } },
  kegiatan: { select: { title: true } },
  lobby: { select: { teamName: true, kegiatan: { select: { title: true } } } },
} as const;

type Context = {
  buyerNote: string | null;
  buyerNoteUpdatedAt: Date | null;
  createdBy: { name: string; faculty: { code: string | null; name: string } | null };
  kegiatan: { title: string } | null;
  lobby: { teamName: string; kegiatan: { title: string } } | null;
};

const contextView = (m: Context) => ({
  teamName: m.lobby?.teamName ?? m.createdBy.name,
  competitionTitle: m.kegiatan?.title ?? m.lobby?.kegiatan.title ?? null,
  buyerName: m.createdBy.name,
  buyerFaculty: m.createdBy.faculty?.code ?? m.createdBy.faculty?.name ?? null,
  buyerNote: m.buyerNote,
  buyerNoteUpdatedAt: m.buyerNoteUpdatedAt,
});

// Permintaan yang menunggu mentor, usulan waktu yang terkirim, dan sesi yang sudah diterima.
// Permintaan yang ditolak atau dibatalkan dihapus dari database, jadi tidak ada di daftar ini.
export async function mentorRequests(userId: string) {
  const mentorId = await mentorIdOf(userId);
  await expireStale();
  const rows = await prisma.mentoringSession.findMany({
    where: { mentorId, state: { in: ["MENUNGGU_MENTOR", "USULAN_WAKTU", "TERKONFIRMASI"] } },
    orderBy: [{ respondBy: { sort: "asc", nulls: "last" } }, { slot: { startsAt: "asc" } }, { id: "asc" }],
    select: {
      id: true, stage: true, state: true, respondBy: true, meetUrl: true, proposedSlotId: true,
      slot: { select: { startsAt: true, endsAt: true } },
      mentoring: { select: contextSelect },
    },
  });
  const proposedIds = rows.flatMap((r) => (r.proposedSlotId ? [r.proposedSlotId] : []));
  const proposed = proposedIds.length
    ? await prisma.mentorSlot.findMany({ where: { id: { in: proposedIds } }, select: { id: true, startsAt: true } })
    : [];
  const proposedAt = new Map(proposed.map((s) => [s.id, s.startsAt]));
  return rows.map(({ mentoring, proposedSlotId, ...r }) => ({
    ...r,
    proposedStartsAt: proposedSlotId ? (proposedAt.get(proposedSlotId) ?? null) : null,
    ...contextView(mentoring),
  }));
}

// Riwayat: sesi selesai, dan sesi hangus karena pembeli tidak hadir (FR-32).
export async function mentorHistory(userId: string) {
  const mentorId = await mentorIdOf(userId);
  await expireStale();
  const rows = await prisma.mentoringSession.findMany({
    where: { mentorId, state: { in: ["SELESAI", "HANGUS"] } },
    orderBy: [{ completedAt: "desc" }, { id: "asc" }],
    take: 200,
    select: {
      id: true, stage: true, state: true, completedAt: true, rating: true, review: true,
      slot: { select: { startsAt: true } },
      mentoring: { select: contextSelect },
    },
  });
  return rows.map(({ mentoring, ...r }) => ({ ...r, ...contextView(mentoring) }));
}

// Rekap honor mingguan Jumat sampai Kamis (FR-67). Periode berjalan belum direkap oleh sistem,
// jadi dihitung dari sesi selesai yang belum masuk rekap mana pun.
export async function mentorHonor(userId: string) {
  const mentorId = await mentorIdOf(userId);
  await ensurePayouts();
  const [payouts, open] = await Promise.all([
    prisma.mentorPayout.findMany({
      where: { mentorId },
      orderBy: { periodStart: "desc" },
      select: {
        id: true, periodStart: true, periodEnd: true, gross: true, platformFee: true, honorTotal: true,
        status: true, paidAt: true, _count: { select: { sessions: true } },
      },
    }),
    prisma.mentoringSession.findMany({
      where: { mentorId, state: { in: ["SELESAI", "HANGUS"] }, payoutId: null },
      select: { honor: true, mentoring: { select: { price: true } } },
    }),
  ]);
  const rows = payouts.map(({ _count, ...p }) => ({ ...p, sessionCount: _count.sessions }));
  if (open.length === 0) return { rows: rows.map((r) => ({ ...r, running: false })) };

  const gross = open.reduce((sum, s) => sum + Math.round(s.mentoring.price / 2), 0);
  const honorTotal = open.reduce((sum, s) => sum + (s.honor ?? honorPerSession(s.mentoring.price)), 0);
  const period = payoutPeriod(new Date());
  return {
    rows: [
      {
        id: null,
        periodStart: period.start,
        periodEnd: period.end,
        gross,
        platformFee: gross - honorTotal,
        honorTotal,
        status: "BELUM_DIREKAP" as const,
        paidAt: null,
        sessionCount: open.length,
        running: true,
      },
      ...rows.map((r) => ({ ...r, running: false })),
    ],
  };
}

// ---------- Lomba yang dibimbing (FR-65) ----------

const openCompetition = (now: Date) => ({ jenis: "LOMBA" as const, published: true, visibleUntil: { gte: now } });

// Lomba yang sudah berakhir otomatis dilepas dari mentor, lalu daftar lomba aktif dikembalikan.
export async function mentorCompetitions(userId: string) {
  const mentorId = await mentorIdOf(userId);
  const now = new Date();
  await prisma.mentorCompetition.deleteMany({ where: { mentorId, kegiatan: { visibleUntil: { lt: now } } } });
  const [list, chosen, teams, confirmed] = await Promise.all([
    prisma.kegiatan.findMany({
      where: openCompetition(now),
      orderBy: [{ deadline: "asc" }, { title: "asc" }],
      select: { id: true, title: true, deadline: true, category: { select: { name: true } } },
    }),
    prisma.mentorCompetition.findMany({ where: { mentorId }, select: { kegiatanId: true } }),
    prisma.mentoring.groupBy({ by: ["kegiatanId"], where: { mentorId, status: "ACTIVE", kegiatanId: { not: null } }, _count: { _all: true } }),
    prisma.mentoringSession.findMany({
      where: { mentorId, state: "TERKONFIRMASI" },
      select: { mentoring: { select: { kegiatanId: true } } },
    }),
  ]);
  const selected = new Set(chosen.map((c) => c.kegiatanId));
  const teamCount = new Map(teams.map((t) => [t.kegiatanId, t._count._all]));
  const lockedIds = new Set(confirmed.flatMap((s) => (s.mentoring.kegiatanId ? [s.mentoring.kegiatanId] : [])));
  return list.map((k) => ({
    id: k.id,
    title: k.title,
    category: k.category?.name ?? null,
    deadline: k.deadline,
    selected: selected.has(k.id),
    teams: teamCount.get(k.id) ?? 0,
    locked: lockedIds.has(k.id),
  }));
}

export async function addMentorCompetition(userId: string, kegiatanId: string) {
  const mentorId = await mentorIdOf(userId);
  const found = await prisma.kegiatan.findFirst({ where: { id: kegiatanId, ...openCompetition(new Date()) }, select: { id: true } });
  if (!found) throw notFound("Lomba tidak ditemukan atau sudah berakhir");
  await prisma.mentorCompetition.upsert({
    where: { mentorId_kegiatanId: { mentorId, kegiatanId } },
    update: {},
    create: { mentorId, kegiatanId },
  });
  return { kegiatanId };
}

export async function removeMentorCompetition(userId: string, kegiatanId: string) {
  const mentorId = await mentorIdOf(userId);
  const chosen = await prisma.mentorCompetition.findUnique({ where: { mentorId_kegiatanId: { mentorId, kegiatanId } }, select: { id: true } });
  if (!chosen) throw notFound("Lomba ini belum kamu pilih");
  const confirmed = await prisma.mentoringSession.count({
    where: { mentorId, state: "TERKONFIRMASI", mentoring: { kegiatanId } },
  });
  if (confirmed > 0) throw conflict("Lomba ini masih punya sesi terkonfirmasi, jadi belum bisa dilepas");
  await prisma.mentorCompetition.delete({ where: { id: chosen.id } });
}

// ---------- Profil mentor (FR-75) ----------

export type ProfilePatch = {
  name?: string;
  bio?: string;
  expertise?: string[];
  meetUrl?: string;
  bankName?: string;
  bankAccountNo?: string;
  bankAccountHolder?: string;
};

const profileSelect = {
  tier: true, reason: true, bio: true, expertise: true, meetUrl: true, veteranPrice: true,
  bankName: true, bankAccountNo: true, bankAccountHolder: true,
  user: { select: { name: true } },
} as const;

type ProfileRow = {
  tier: "BUDDY" | "ACE" | "VETERAN";
  reason: string | null;
  bio: string;
  expertise: string[];
  meetUrl: string;
  bankName: string | null;
  bankAccountNo: string | null;
  bankAccountHolder: string | null;
  user: { name: string };
};

const profileView = (m: ProfileRow) => ({
  name: m.user.name,
  tier: m.tier,
  price: priceFor(m),
  reason: m.reason,
  bio: m.bio,
  expertise: m.expertise,
  meetUrl: m.meetUrl,
  bank: { name: m.bankName, accountNo: m.bankAccountNo, holder: m.bankAccountHolder },
  bankComplete: Boolean(m.bankName && m.bankAccountNo && m.bankAccountHolder),
});

export async function mentorProfile(userId: string) {
  const mentor = await prisma.mentor.findUnique({ where: { userId }, select: profileSelect });
  if (!mentor) throw notFound("Akun ini belum terdaftar sebagai mentor");
  return profileView(mentor);
}

export async function updateMentorProfile(userId: string, patch: ProfilePatch) {
  const current = await prisma.mentor.findUnique({ where: { userId }, select: { id: true, bankName: true, bankAccountNo: true, bankAccountHolder: true } });
  if (!current) throw notFound("Akun ini belum terdaftar sebagai mentor");

  // Rekening harus utuh: bank, nomor, dan nama pemilik terisi bersama atau kosong bersama.
  const bank = {
    bankName: patch.bankName ?? current.bankName,
    bankAccountNo: patch.bankAccountNo ?? current.bankAccountNo,
    bankAccountHolder: patch.bankAccountHolder ?? current.bankAccountHolder,
  };
  const missing = (Object.keys(bank) as (keyof typeof bank)[]).filter((key) => !bank[key]);
  if (missing.length > 0 && missing.length < 3) {
    throw badRequest("Input tidak valid", Object.fromEntries(missing.map((key) => [key, "Lengkapi data rekening"])));
  }

  const [updated] = await prisma.$transaction([
    prisma.mentor.update({
      where: { id: current.id },
      data: {
        bio: patch.bio,
        expertise: patch.expertise,
        meetUrl: patch.meetUrl,
        ...bank,
      },
      select: profileSelect,
    }),
    ...(patch.name ? [prisma.user.update({ where: { id: userId }, data: { name: patch.name } })] : []),
  ]);
  return profileView({ ...updated, user: { name: patch.name ?? updated.user.name } });
}

// Overview Panel Admin: metrik utama, tren pendaftaran, kategori lomba aktif, antrean verifikasi,
// sesi mentoring minggu ini, dan pembayaran untuk periode 7 hari, bulan ini, atau 3 bulan (FR-36).
import type { Prisma, SessionState } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { expireStaleTransactions } from "./admin.js";
import { weekRange } from "./mentoring.js";

export const OVERVIEW_PERIODS = ["7d", "month", "3m"] as const;
export type OverviewPeriod = (typeof OVERVIEW_PERIODS)[number];

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const JAKARTA = 7 * HOUR;
const QUEUE_SIZE = 3;
// Sesi yang jamnya sudah pasti: dipakai untuk kalender minggu ini dan daftar hari ini.
const SCHEDULED: SessionState[] = ["TERKONFIRMASI", "SELESAI"];
// Sesi yang belum selesai dan jadwalnya belum lewat dihitung sebagai sesi berjalan.
const OPEN: SessionState[] = ["MENUNGGU_MENTOR", "USULAN_WAKTU", "TERKONFIRMASI"];

/** 00.00 WIB pada tanggal Jakarta `at`, digeser `days` hari. */
function dayStart(at: Date, days = 0) {
  const local = new Date(at.getTime() + JAKARTA);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + days) - JAKARTA);
}

/** Tanggal 1 pukul 00.00 WIB pada bulan Jakarta `at`, digeser `months` bulan. */
function monthStart(at: Date, months = 0) {
  const local = new Date(at.getTime() + JAKARTA);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + months, 1) - JAKARTA);
}

interface Span {
  from: Date;
  to: Date;
}

/**
 * Jendela periode berjalan, jendela pembanding sepanjang waktu yang sudah lewat di periode berjalan,
 * dan awal tiap ember grafik tren (urut naik).
 */
function periodPlan(period: OverviewPeriod, now: Date) {
  let unit: "day" | "week" | "month";
  let starts: Date[];
  let from: Date;
  let previousFrom: Date;
  if (period === "7d") {
    unit = "day";
    starts = Array.from({ length: 7 }, (_, i) => dayStart(now, i - 6));
    from = starts[0];
    previousFrom = dayStart(now, -13);
  } else if (period === "3m") {
    // 13 minggu = 91 hari termasuk hari ini, misalnya 9 Sep sampai 8 Des.
    unit = "week";
    starts = Array.from({ length: 13 }, (_, i) => dayStart(now, i * 7 - 90));
    from = starts[0];
    previousFrom = dayStart(now, -181);
  } else {
    unit = "month";
    starts = Array.from({ length: 6 }, (_, i) => monthStart(now, i - 5));
    from = monthStart(now);
    previousFrom = monthStart(now, -1);
  }
  const elapsed = now.getTime() - from.getTime();
  const previous: Span = { from: previousFrom, to: new Date(Math.min(previousFrom.getTime() + elapsed, from.getTime())) };
  return { unit, starts, current: { from, to: now } satisfies Span, previous };
}

const within = (span: Span) => ({ gte: span.from, lt: span.to });
const upTo = (span: Span) => ({ gte: span.from, lte: span.to });

/** Lomba yang tayang pada saat `at`. */
const activeLombaAt = (at: Date): Prisma.KegiatanWhereInput => ({
  jenis: "LOMBA",
  published: true,
  createdAt: { lte: at },
  visibleUntil: { gte: at },
});

/** Hitung berapa tanggal di `dates` yang jatuh di tiap ember yang dimulai pada `starts`. */
function bucketCounts(starts: Date[], dates: Date[]) {
  const counts = starts.map(() => 0);
  for (const date of dates) {
    const time = date.getTime();
    for (let i = starts.length - 1; i >= 0; i -= 1) {
      if (time >= starts[i].getTime()) {
        counts[i] += 1;
        break;
      }
    }
  }
  return counts;
}

export async function overview(period: OverviewPeriod = "month", now = new Date()) {
  await expireStaleTransactions(now);
  const { unit, starts, current, previous } = periodPlan(period, now);
  const trendSpan: Span = { from: starts[0], to: now };
  const week = weekRange(now);
  const todayStart = dayStart(now).getTime();
  const tomorrowStart = dayStart(now, 1).getTime();

  const [
    activeNow,
    activeBefore,
    teamsFormed,
    teamsFormedBefore,
    openSessions,
    pendingLomba,
    pendingMentor,
    pendingResults,
    userDates,
    lobbyDates,
    usersCurrent,
    usersPrevious,
    teamsCurrent,
    teamsPrevious,
    byCategory,
    categories,
    lombaQueue,
    mentorQueue,
    resultQueue,
    weekSessions,
    paid,
    failed24h,
  ] = await Promise.all([
    prisma.kegiatan.count({ where: activeLombaAt(now) }),
    prisma.kegiatan.count({ where: activeLombaAt(current.from) }),
    // Lobby LOCKED bersifat final dan barisnya tidak diubah lagi (docs/lobby.md aturan 16),
    // jadi updatedAt-nya adalah waktu tim resmi terbentuk.
    prisma.lobby.count({ where: { status: "LOCKED", updatedAt: upTo(current) } }),
    prisma.lobby.count({ where: { status: "LOCKED", updatedAt: within(previous) } }),
    prisma.mentoringSession.count({ where: { state: { in: OPEN }, slot: { endsAt: { gte: now } } } }),
    prisma.competitionSubmission.count({ where: { status: "MENUNGGU" } }),
    prisma.mentorApplication.count({ where: { status: "PENDING" } }),
    prisma.teamReport.count({ where: { kind: "RESULT", status: "PENDING" } }),
    prisma.user.findMany({ where: { createdAt: upTo(trendSpan) }, select: { createdAt: true } }),
    prisma.lobby.findMany({ where: { createdAt: upTo(trendSpan) }, select: { createdAt: true } }),
    prisma.user.count({ where: { createdAt: upTo(current) } }),
    prisma.user.count({ where: { createdAt: within(previous) } }),
    prisma.lobby.count({ where: { createdAt: upTo(current) } }),
    prisma.lobby.count({ where: { createdAt: within(previous) } }),
    prisma.kegiatan.groupBy({ by: ["categoryId"], where: activeLombaAt(now), _count: { _all: true } }),
    prisma.kegiatanCategory.findMany({ select: { id: true, name: true } }),
    prisma.competitionSubmission.findMany({
      where: { status: "MENUNGGU" },
      orderBy: { createdAt: "desc" },
      take: QUEUE_SIZE,
      select: {
        id: true,
        title: true,
        organizer: true,
        createdAt: true,
        // Urutan sama dengan halaman Tinjau, supaya kategori usulan cabang pertama cocok.
        tracks: { orderBy: { id: "asc" }, select: { category: true, deadline: true } },
      },
    }),
    prisma.mentorApplication.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: QUEUE_SIZE,
      select: {
        id: true, fullName: true, fields: true, currentStatus: true, campusName: true, company: true, createdAt: true,
      },
    }),
    prisma.teamReport.findMany({
      where: { kind: "RESULT", status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: QUEUE_SIZE,
      select: {
        id: true, rank: true, createdAt: true,
        lobby: { select: { teamName: true } },
        kegiatan: { select: { title: true } },
      },
    }),
    prisma.mentoringSession.findMany({
      where: { state: { in: SCHEDULED }, slot: { startsAt: { gte: week.start, lt: week.end } } },
      orderBy: { slot: { startsAt: "asc" } },
      select: {
        id: true,
        state: true,
        slot: { select: { startsAt: true, endsAt: true } },
        bookedBy: { select: { name: true } },
        mentor: { select: { user: { select: { name: true } } } },
        mentoring: { select: { lobby: { select: { teamName: true } } } },
      },
    }),
    prisma.transaction.aggregate({
      where: { status: "PAID", paidAt: upTo(current) },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.transaction.count({ where: { status: "FAILED", createdAt: { gte: new Date(now.getTime() - DAY) } } }),
  ]);

  const users = bucketCounts(starts, userDates.map((u) => u.createdAt));
  const teams = bucketCounts(starts, lobbyDates.map((l) => l.createdAt));

  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const categoryId = new Map(categories.map((c) => [c.name, c.id]));
  const categoryRows = byCategory
    .map((row) => ({
      id: row.categoryId,
      name: row.categoryId === null ? "Tanpa kategori" : (categoryName.get(row.categoryId) ?? "Tanpa kategori"),
      count: row._count._all,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "id"));

  const days = Array.from({ length: 7 }, (_, i) => ({ date: new Date(week.start.getTime() + i * DAY), count: 0 }));
  for (const session of weekSessions) {
    const index = Math.floor((session.slot.startsAt.getTime() - week.start.getTime()) / DAY);
    if (days[index]) days[index].count += 1;
  }
  const today = weekSessions
    .filter((s) => s.slot.startsAt.getTime() >= todayStart && s.slot.startsAt.getTime() < tomorrowStart)
    .map((s) => ({
      id: s.id,
      state: s.state,
      startsAt: s.slot.startsAt,
      endsAt: s.slot.endsAt,
      participant: s.bookedBy.name,
      team: s.mentoring.lobby?.teamName ?? null,
      mentor: s.mentor.user.name,
    }));

  return {
    period,
    generatedAt: now,
    window: current,
    metrics: {
      activeLomba: { value: activeNow, previous: activeBefore },
      teamsFormed: { value: teamsFormed, previous: teamsFormedBefore },
      sessions: { open: openSessions, today: today.length },
      queue: { total: pendingLomba + pendingMentor + pendingResults, lomba: pendingLomba, mentor: pendingMentor, results: pendingResults },
    },
    trend: {
      unit,
      buckets: starts.map((start, i) => ({ start, users: users[i], teams: teams[i] })),
      users: { current: usersCurrent, previous: usersPrevious },
      teams: { current: teamsCurrent, previous: teamsPrevious },
    },
    categories: categoryRows,
    queue: {
      lomba: lombaQueue.map((s) => {
        const category = s.tracks.find((t) => t.category)?.category ?? null;
        const deadlines = s.tracks.map((t) => t.deadline.getTime());
        return {
          id: s.id,
          title: s.title,
          organizer: s.organizer,
          category,
          // Sama dengan aturan saat disetujui: lomba tutup bersama cabang terakhir.
          deadline: deadlines.length ? new Date(Math.max(...deadlines)) : null,
          createdAt: s.createdAt,
          // Kategori master yang namanya sama dengan pilihan pengaju; null berarti admin perlu memilih di halaman Tinjau.
          suggestedCategoryId: (s.tracks[0]?.category && categoryId.get(s.tracks[0].category)) ?? null,
        };
      }),
      mentor: mentorQueue,
      results: resultQueue.map((r) => ({
        id: r.id,
        rank: r.rank,
        createdAt: r.createdAt,
        teamName: r.lobby.teamName,
        kegiatanTitle: r.kegiatan.title,
      })),
    },
    sessions: { weekStart: week.start, days, today },
    payments: { total: paid._sum.amount ?? 0, count: paid._count._all, failed24h },
  };
}

// Lomba Saya dan Lapor Hasil (FR-60 sampai FR-64).
import { type Prisma, type ReportKind, type ResultRank } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { conflict, forbidden, notFound } from "../lib/errors.js";
import { notify } from "./notify.js";

export type ReportInput = {
  kind: ReportKind;
  stageName: string;
  rank?: ResultRank;
};

// Pelaporan: pendaftaran dan lolos tahap langsung tercatat; hasil akhir menunggu admin (FR-64).
export async function submitReport(
  lobbyId: string,
  userId: string,
  input: ReportInput,
  file: { buffer: Buffer; mime: string; size: number } | undefined,
) {
  return prisma.$transaction(async (tx) => {
    // Kunci tim supaya dua laporan bersamaan tidak lolos bersama.
    await tx.$queryRaw`SELECT id FROM "Lobby" WHERE id = ${lobbyId} FOR UPDATE`;
    const lobby = await tx.lobby.findUnique({
      where: { id: lobbyId },
      select: { id: true, status: true, kegiatanId: true, teamName: true, members: { where: { status: "ACCEPTED" }, select: { userId: true } } },
    });
    if (!lobby) throw notFound("Lobby tidak ditemukan");
    if (lobby.status !== "LOCKED") throw conflict("Laporan hanya untuk tim yang sudah terkunci");
    if (!lobby.members.some((m) => m.userId === userId)) throw forbidden("Hanya anggota tim yang bisa melapor");

    if (input.kind === "REGISTERED") {
      const exists = await tx.teamReport.findFirst({ where: { lobbyId, kind: "REGISTERED" }, select: { id: true } });
      if (exists) throw conflict("Bukti pendaftaran sudah dikirim");
    }
    if (input.kind === "RESULT") {
      const open = await tx.teamReport.findFirst({
        where: { lobbyId, kind: "RESULT", status: { in: ["PENDING", "APPROVED"] } },
        select: { id: true },
      });
      if (open) throw conflict("Hasil akhir sudah dilaporkan");
    }

    const status = input.kind === "RESULT" ? "PENDING" : "APPROVED";
    const created = await tx.teamReport.create({
      data: {
        lobbyId,
        kegiatanId: lobby.kegiatanId,
        kind: input.kind,
        stageName: input.kind === "STAGE" ? input.stageName : null,
        rank: input.kind === "RESULT" ? input.rank : null,
        status,
        reportedById: userId,
        reviewedAt: status === "APPROVED" ? new Date() : null,
        file: file ? { create: { mime: file.mime, size: file.size, data: Buffer.from(file.buffer) } } : undefined,
      },
      select: { id: true, kind: true, status: true },
    });
    return created;
  });
}

// Lomba Saya: tim terkunci tempat pengguna menjadi anggota (FR-60).
export async function myCompetitions(userId: string) {
  const now = new Date();
  const lobbies = await prisma.lobby.findMany({
    where: { status: "LOCKED", members: { some: { userId, status: "ACCEPTED" } } },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: {
      id: true,
      teamName: true,
      kegiatan: { select: { id: true, title: true, deadline: true, announcementAt: true } },
      teamReports: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true, kind: true, stageName: true, rank: true, status: true,
          reviewNote: true, createdAt: true, file: { select: { id: true } },
        },
      },
    },
  });
  return lobbies.map(({ teamReports, kegiatan, ...lobby }) => ({
    lobby: { id: lobby.id, teamName: lobby.teamName },
    kegiatan,
    // Berjalan sampai pengumuman lewat; sesudahnya masuk tab Selesai.
    tab: kegiatan.announcementAt && kegiatan.announcementAt < now ? "SELESAI" : "BERJALAN",
    reports: teamReports.map(({ file, ...r }) => ({ ...r, hasFile: Boolean(file) })),
  }));
}

// Admin: laporan yang menunggu atau sudah diproses.
export async function listReports(query: { status?: "PENDING" | "APPROVED" | "REJECTED"; kind?: ReportKind; q?: string; page: number; limit: number }) {
  const where: Prisma.TeamReportWhereInput = {
    ...(query.status && { status: query.status }),
    ...(query.kind && { kind: query.kind }),
    ...(query.q && {
      OR: [
        { lobby: { teamName: { contains: query.q, mode: "insensitive" } } },
        { kegiatan: { title: { contains: query.q, mode: "insensitive" } } },
      ],
    }),
  };
  const [total, rows] = await Promise.all([
    prisma.teamReport.count({ where }),
    prisma.teamReport.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: {
        id: true, kind: true, stageName: true, rank: true, status: true, reviewNote: true, createdAt: true,
        lobby: { select: { id: true, teamName: true } },
        kegiatan: { select: { id: true, title: true } },
        reportedBy: { select: { id: true, name: true } },
        file: { select: { id: true } },
      },
    }),
  ]);
  return {
    data: rows.map(({ file, ...r }) => ({ ...r, hasFile: Boolean(file) })),
    meta: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) },
  };
}

async function reviewable(id: string) {
  const report = await prisma.teamReport.findUnique({
    where: { id },
    select: { id: true, kind: true, status: true, lobbyId: true },
  });
  if (!report) throw notFound("Laporan tidak ditemukan");
  if (report.kind !== "RESULT") throw conflict("Hanya hasil akhir yang perlu verifikasi admin");
  if (report.status !== "PENDING") throw conflict("Laporan ini sudah diproses");
  return report;
}

async function notifyTeam(lobbyId: string, title: string, body: string) {
  const members = await prisma.lobbyMember.findMany({
    where: { lobbyId, status: "ACCEPTED" },
    select: { userId: true },
  });
  await notify(prisma, members.map((m) => m.userId), "REPORT_REVIEWED", title, body);
}

// FR-64: admin menyetujui hasil; prestasi tampil di profil semua anggota.
export async function approveReport(id: string) {
  const report = await reviewable(id);
  await prisma.teamReport.update({ where: { id }, data: { status: "APPROVED", reviewedAt: new Date() } });
  await notifyTeam(report.lobbyId, "Hasil akhir disetujui", "Hasil akhir tim kamu sudah diverifikasi admin dan tampil di profil.");
  return { id, status: "APPROVED" as const };
}

export async function rejectReport(id: string, reason: string) {
  const report = await reviewable(id);
  await prisma.teamReport.update({
    where: { id },
    data: { status: "REJECTED", reviewNote: reason, reviewedAt: new Date() },
  });
  await notifyTeam(report.lobbyId, "Hasil akhir ditolak", `Admin menolak laporan hasil: ${reason}. Tim bisa mengirim ulang.`);
  return { id, status: "REJECTED" as const };
}

// Prestasi terverifikasi di profil (FR-3): hasil akhir yang disetujui untuk tim tempat pengguna anggota.
export async function achievementsOf(userId: string) {
  const rows = await prisma.teamReport.findMany({
    where: { kind: "RESULT", status: "APPROVED", lobby: { members: { some: { userId, status: "ACCEPTED" } } } },
    orderBy: [{ reviewedAt: "desc" }, { id: "asc" }],
    select: { id: true, rank: true, reviewedAt: true, kegiatan: { select: { id: true, title: true } } },
  });
  return rows.map((r) => ({ id: r.id, rank: r.rank, approvedAt: r.reviewedAt, kegiatan: r.kegiatan }));
}

// Berkas laporan: admin, atau anggota tim yang sudah diterima.
export async function reportFile(id: string, userId: string, isAdmin: boolean) {
  const report = await prisma.teamReport.findUnique({
    where: { id },
    select: {
      lobbyId: true,
      file: { select: { data: true, mime: true } },
      lobby: { select: { members: { where: { userId, status: "ACCEPTED" }, select: { id: true } } } },
    },
  });
  if (!report) throw notFound("Laporan tidak ditemukan");
  if (!isAdmin && report.lobby.members.length === 0) throw forbidden("Berkas ini hanya untuk anggota tim");
  if (!report.file) throw notFound("Berkas tidak ada");
  return report.file;
}

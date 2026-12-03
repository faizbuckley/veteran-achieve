// Tab Participants (FR-54) dan tanda ikut lomba (FR-59). Status HAS_TEAM tidak disimpan:
// dihitung dari lobby yang sudah LOCKED untuk lomba ini.
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { notFound } from "../lib/errors.js";
import { publicWhere } from "./kegiatan.js";
import type { ParticipantsQuery } from "../schemas/lobby.js";

type Status = "LOOKING" | "SOLO";

// Hanya lomba yang tayang yang punya daftar peserta; seminar tidak.
async function requireLomba(kegiatanId: string) {
  const item = await prisma.kegiatan.findFirst({
    where: { id: kegiatanId, jenis: "LOMBA", ...publicWhere() },
    select: { id: true },
  });
  if (!item) throw notFound("Lomba tidak ditemukan");
}

export async function setParticipation(userId: string, kegiatanId: string, status: Status) {
  await requireLomba(kegiatanId);
  await prisma.kegiatanParticipant.upsert({
    where: { kegiatanId_userId: { kegiatanId, userId } },
    create: { kegiatanId, userId, status },
    update: { status },
  });
}

export async function clearParticipation(userId: string, kegiatanId: string) {
  await prisma.kegiatanParticipant.deleteMany({ where: { userId, kegiatanId } });
}

// Pengguna yang anggotanya di lobby terkunci untuk lomba ini: sudah punya tim.
async function teamedUserIds(kegiatanId: string) {
  const rows = await prisma.lobbyMember.findMany({
    where: { status: "ACCEPTED", lobby: { kegiatanId, status: "LOCKED" } },
    select: { userId: true },
  });
  return [...new Set(rows.map((r) => r.userId))];
}

export async function listParticipants(kegiatanId: string, q: ParticipantsQuery) {
  await requireLomba(kegiatanId);
  const teamed = await teamedUserIds(kegiatanId);

  // Filter status: HAS_TEAM dari lobby terkunci; LOOKING/SOLO hanya bagi yang belum punya tim.
  const statusWhere: Prisma.KegiatanParticipantWhereInput =
    q.status === "HAS_TEAM"
      ? { userId: { in: teamed } }
      : q.status
        ? { status: q.status, userId: { notIn: teamed } }
        : {};

  const where: Prisma.KegiatanParticipantWhereInput = {
    kegiatanId,
    ...statusWhere,
    user: {
      deletedAt: null,
      ...(q.facultyId && { facultyId: q.facultyId }),
      // Pencocokan skill persis (huruf besar kecil berpengaruh), sesuai array di database.
      ...(q.skill && {
        skillProfile: { OR: [{ skills: { has: q.skill } }, { specialties: { has: q.skill } }] },
      }),
    },
  };

  const [total, rows] = await Promise.all([
    prisma.kegiatanParticipant.count({ where }),
    prisma.kegiatanParticipant.findMany({
      where,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      select: {
        status: true,
        user: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            angkatan: true,
            faculty: { select: { id: true, name: true, code: true } },
            skillProfile: { select: { skills: true, specialties: true, interests: true } },
          },
        },
      },
    }),
  ]);

  const teamedSet = new Set(teamed);
  const data = rows.map(({ status, user }) => ({
    userId: user.id,
    name: user.name,
    avatarUrl: user.avatarUrl,
    angkatan: user.angkatan,
    faculty: user.faculty,
    status: teamedSet.has(user.id) ? "HAS_TEAM" : status,
    skills: user.skillProfile?.skills ?? [],
    specialties: user.skillProfile?.specialties ?? [],
    interests: user.skillProfile?.interests ?? [],
  }));

  return {
    data,
    meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) },
  };
}

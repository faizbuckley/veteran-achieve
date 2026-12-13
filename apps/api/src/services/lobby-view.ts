// Bentuk data lobby yang dikirim ke FE. Email tidak pernah ikut.
import { type Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { notFound } from "../lib/errors.js";
import { KICK_LABEL, type BrowseQuery } from "../schemas/lobby.js";

const person = {
  id: true,
  name: true,
  avatarUrl: true,
  faculty: { select: { id: true, name: true, code: true } },
  studyProgram: { select: { id: true, name: true, level: true } },
} satisfies Prisma.UserSelect;

const cardSelect = {
  id: true,
  teamName: true,
  status: true,
  slots: true,
  openRoles: true,
  createdAt: true,
  expiredSinceResponse: true,
  kegiatan: { select: { id: true, title: true, deadline: true } },
  track: { select: { id: true, name: true } },
  host: { select: person },
  _count: { select: { members: { where: { status: "ACCEPTED" } } } },
} satisfies Prisma.LobbySelect;

function toCard({ _count, expiredSinceResponse, ...lobby }: Prisma.LobbyGetPayload<{ select: typeof cardSelect }>) {
  return { ...lobby, filledSlots: _count.members, slowResponder: expiredSinceResponse >= 3 };
}

const pageMeta = (page: number, limit: number, total: number) => ({
  page, limit, total, totalPages: Math.ceil(total / limit),
});

export async function browseLobbies(q: BrowseQuery) {
  const where: Prisma.LobbyWhereInput = {
    status: { in: ["OPEN", "READY"] },
    // FR-57: lobby yang membiarkan 3 permintaan kedaluwarsa disembunyikan sampai host menjawab.
    expiredSinceResponse: { lt: 3 },
    kegiatan: { published: true, deadline: { gte: new Date() } },
    ...(q.q && {
      OR: [
        { teamName: { contains: q.q, mode: "insensitive" } },
        { kegiatan: { title: { contains: q.q, mode: "insensitive" } } },
      ],
    }),
    ...(q.kegiatanId && { kegiatanId: q.kegiatanId }),
    ...(q.trackId && { trackId: q.trackId }),
    ...(q.role && { openRoles: { has: q.role } }),
    // FR-48: fakultas dan prodi mengacu pada host.
    ...((q.facultyId || q.studyProgramId) && {
      host: { facultyId: q.facultyId, studyProgramId: q.studyProgramId },
    }),
  };
  const [total, rows] = await Promise.all([
    prisma.lobby.count({ where }),
    prisma.lobby.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      select: cardSelect,
    }),
  ]);
  return { data: rows.map(toCard), meta: pageMeta(q.page, q.limit, total) };
}

export async function myLobbies(userId: string, page: number, limit: number) {
  const where: Prisma.LobbyWhereInput = {
    members: { some: { userId, status: { in: ["ACCEPTED", "PENDING"] } } },
  };
  const [total, rows] = await Promise.all([
    prisma.lobby.count({ where }),
    prisma.lobby.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        ...cardSelect,
        hostId: true,
        members: { where: { userId }, select: { status: true, origin: true, role: true } },
      },
    }),
  ]);
  const data = rows.map(({ members, hostId, ...row }) => ({
    ...toCard(row),
    me: { isHost: hostId === userId, ...members[0] },
  }));
  return { data, meta: pageMeta(page, limit, total) };
}

// Pratinjau untuk tautan undangan: tanpa login, tanpa data anggota.
export async function previewByCode(inviteCode: string) {
  const lobby = await prisma.lobby.findFirst({
    where: { inviteCode, kegiatan: { published: true } },
    select: cardSelect,
  });
  if (!lobby) throw notFound("Tautan undangan tidak berlaku");
  const { id, teamName, status, slots, openRoles, kegiatan, filledSlots } = toCard(lobby);
  return { id, teamName, status, slots, filledSlots, openRoles, kegiatan };
}

// Detail ruang lobby (dipakai polling). Kode undangan dan daftar menunggu hanya untuk host.
export async function lobbyDetail(lobbyId: string, viewerId: string) {
  const lobby = await prisma.lobby.findUnique({
    where: { id: lobbyId },
    select: {
      id: true,
      teamName: true,
      description: true,
      status: true,
      slots: true,
      rolesNeeded: true,
      openRoles: true,
      hostId: true,
      inviteCode: true,
      expiredSinceResponse: true,
      createdAt: true,
      updatedAt: true,
      kegiatan: { select: { id: true, title: true, deadline: true } },
      track: { select: { id: true, name: true, minMembers: true, maxMembers: true } },
      members: {
        orderBy: [{ joinedAt: "asc" }, { createdAt: "asc" }],
        select: {
          status: true, origin: true, role: true, ready: true, note: true, rejectReason: true,
          kickReason: true, kickNote: true,
          user: { select: { ...person, email: true } },
        },
      },
      // Riwayat lobby (FR-93, FR-94), terbaru dulu.
      logs: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { id: true, type: true, message: true, createdAt: true },
      },
    },
  });
  if (!lobby) throw notFound("Lobby tidak ditemukan");

  const { members, inviteCode, expiredSinceResponse, logs, ...rest } = lobby;
  const isHost = lobby.hostId === viewerId;
  const mine = members.find((m) => m.user.id === viewerId);
  const accepted = members.filter((m) => m.status === "ACCEPTED");
  // Email anggota hanya untuk anggota yang sudah diterima (FR-15).
  const viewerIsMember = mine?.status === "ACCEPTED";
  const profile = ({ id, email: _email, ...user }: (typeof members)[number]["user"]) => ({
    userId: id,
    ...user,
  });
  const withEmail = (m: (typeof members)[number]) => ({
    ...profile(m.user),
    ...(viewerIsMember && { email: m.user.email }),
  });

  return {
    ...rest,
    filledSlots: accepted.length,
    slowResponder: expiredSinceResponse >= 3,
    members: accepted.map((m) => ({
      ...withEmail(m),
      role: m.role,
      ready: m.ready,
      isHost: m.user.id === lobby.hostId,
    })),
    me: mine
      ? {
          isHost, status: mine.status, origin: mine.origin, role: mine.role, reason: mine.rejectReason,
          // FR-94: yang dikeluarkan melihat alasannya.
          ...(mine.status === "KICKED" && mine.kickReason && {
            kick: { reason: KICK_LABEL[mine.kickReason], note: mine.kickNote },
          }),
        }
      : null,
    // Riwayat hanya untuk anggota tim (termasuk host).
    ...(viewerIsMember && { history: logs }),
    ...(isHost && {
      inviteCode,
      pending: members
        .filter((m) => m.status === "PENDING")
        .map((m) => ({ ...profile(m.user), role: m.role, origin: m.origin, note: m.note })),
    }),
  };
}

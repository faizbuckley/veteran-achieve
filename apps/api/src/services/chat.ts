// Chat teks sederhana di ruang lobby (FR-22). Anggota tim saja; diambil dengan polling.
import { prisma } from "../lib/prisma.js";
import { conflict, forbidden, notFound } from "../lib/errors.js";

const MESSAGE_SELECT = {
  id: true,
  body: true,
  createdAt: true,
  authorId: true,
  author: { select: { name: true } },
} as const;

const view = (m: { id: string; body: string; createdAt: Date; authorId: string; author: { name: string } }) => ({
  id: m.id,
  body: m.body,
  createdAt: m.createdAt,
  authorId: m.authorId,
  authorName: m.author.name,
});

async function requireMember(lobbyId: string, userId: string) {
  const lobby = await prisma.lobby.findUnique({
    where: { id: lobbyId },
    select: { status: true, members: { where: { userId, status: "ACCEPTED" }, select: { id: true } } },
  });
  if (!lobby) throw notFound("Lobby tidak ditemukan");
  if (lobby.members.length === 0) throw forbidden("Hanya anggota tim yang bisa membaca dan mengirim pesan");
  return lobby;
}

// Tanpa after: 50 pesan terakhir. Dengan after: pesan yang lebih baru, untuk polling.
export async function listMessages(lobbyId: string, userId: string, after?: Date) {
  await requireMember(lobbyId, userId);
  if (after) {
    const rows = await prisma.lobbyMessage.findMany({
      where: { lobbyId, createdAt: { gt: after } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: 100,
      select: MESSAGE_SELECT,
    });
    return { data: rows.map(view) };
  }
  const rows = await prisma.lobbyMessage.findMany({
    where: { lobbyId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 50,
    select: MESSAGE_SELECT,
  });
  return { data: rows.reverse().map(view) };
}

export async function postMessage(lobbyId: string, userId: string, body: string) {
  const lobby = await requireMember(lobbyId, userId);
  if (lobby.status === "DISBANDED") throw conflict("Lobby sudah bubar");
  const created = await prisma.lobbyMessage.create({
    data: { lobbyId, authorId: userId, body },
    select: MESSAGE_SELECT,
  });
  return view(created);
}

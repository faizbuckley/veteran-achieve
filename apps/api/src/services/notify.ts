// Notifikasi dalam aplikasi (FR-55). Dipanggil dari dalam transaksi bila kejadiannya juga di transaksi.
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { notFound } from "../lib/errors.js";

type Db = Prisma.TransactionClient | typeof prisma;

export async function notify(db: Db, userIds: string[], type: string, title: string, body: string) {
  const unique = [...new Set(userIds)];
  if (unique.length === 0) return;
  await db.notification.createMany({ data: unique.map((userId) => ({ userId, type, title, body })) });
}

export async function listNotifications(userId: string, page: number, limit: number) {
  const [total, unread, rows] = await Promise.all([
    prisma.notification.count({ where: { userId } }),
    prisma.notification.count({ where: { userId, readAt: null } }),
    prisma.notification.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
      select: { id: true, type: true, title: true, body: true, readAt: true, createdAt: true },
    }),
  ]);
  return {
    data: rows,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit), unread },
  };
}

export async function markRead(userId: string, id: string) {
  const { count } = await prisma.notification.updateMany({
    where: { id, userId, readAt: null },
    data: { readAt: new Date() },
  });
  if (count === 0) {
    const exists = await prisma.notification.findFirst({ where: { id, userId }, select: { id: true } });
    if (!exists) throw notFound("Notifikasi tidak ditemukan");
  }
}

export async function markAllRead(userId: string) {
  await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}

// FR-39: pengingat H-3 untuk lomba yang di-bookmark. Dibuat saat pengguna membuka notifikasi,
// sekali per lomba (refId mencegah pengingat ganda).
export async function refreshDeadlineReminders(userId: string) {
  const now = new Date();
  const soon = await prisma.bookmark.findMany({
    where: {
      userId,
      kegiatan: { published: true, jenis: "LOMBA", deadline: { gte: now, lte: new Date(now.getTime() + 3 * 86_400_000) } },
    },
    select: { kegiatan: { select: { id: true, title: true, deadline: true } } },
  });
  if (soon.length === 0) return;
  const ids = soon.map((b) => b.kegiatan.id);
  const existing = await prisma.notification.findMany({
    where: { userId, type: "DEADLINE_REMINDER", refId: { in: ids } },
    select: { refId: true },
  });
  const done = new Set(existing.map((e) => e.refId));
  for (const { kegiatan } of soon) {
    if (done.has(kegiatan.id)) continue;
    const date = kegiatan.deadline!.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    await prisma.notification.create({
      data: {
        userId,
        type: "DEADLINE_REMINDER",
        title: "Deadline lomba H-3",
        body: `${kegiatan.title} ditutup ${date}.`,
        refId: kegiatan.id,
      },
    });
  }
}

// FR-58: pengingat H-7, H-3, dan H-1 sebelum tutup pendaftaran untuk lobby yang belum terkunci.
// Dibuat saat anggota membuka notifikasi; sekali per tahap (refId memuat tahap).
export async function refreshLobbyReminders(userId: string) {
  const now = new Date();
  const memberships = await prisma.lobbyMember.findMany({
    where: {
      userId,
      status: "ACCEPTED",
      lobby: { status: { in: ["OPEN", "READY"] }, kegiatan: { deadline: { gt: now, lte: new Date(now.getTime() + 7 * 86_400_000) } } },
    },
    select: { lobbyId: true, lobby: { select: { teamName: true, kegiatan: { select: { title: true, deadline: true } } } } },
  });
  if (memberships.length === 0) return;
  const refs = memberships.flatMap((m) => ["H7", "H3", "H1"].map((t) => `${m.lobbyId}:${t}`));
  const sent = await prisma.notification.findMany({
    where: { userId, type: "LOBBY_DEADLINE", refId: { in: refs } },
    select: { refId: true },
  });
  const done = new Set(sent.map((n) => n.refId));
  for (const m of memberships) {
    const deadline = m.lobby.kegiatan.deadline!;
    const daysLeft = (deadline.getTime() - now.getTime()) / 86_400_000;
    const tiers = [
      { tag: "H7", label: "H-7", within: 7 },
      { tag: "H3", label: "H-3", within: 3 },
      { tag: "H1", label: "H-1", within: 1 },
    ].filter((t) => daysLeft <= t.within);
    for (const t of tiers) {
      const ref = `${m.lobbyId}:${t.tag}`;
      if (done.has(ref)) continue;
      const date = deadline.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
      const tail = t.tag === "H1" ? " Putuskan lanjut atau bubar tim sekarang." : "";
      await prisma.notification.create({
        data: {
          userId,
          type: "LOBBY_DEADLINE",
          title: `Pendaftaran tutup ${t.label}`,
          body: `Tim ${m.lobby.teamName} belum terkunci. Pendaftaran ${m.lobby.kegiatan.title} tutup ${date}.${tail}`,
          refId: ref,
        },
      });
    }
  }
}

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

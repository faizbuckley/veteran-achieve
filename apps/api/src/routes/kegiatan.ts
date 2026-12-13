import { Router } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { notFound } from "../lib/errors.js";
import { listQuery } from "../schemas/kegiatan.js";
import { participantsQuery, participationInput } from "../schemas/lobby.js";
import { clearParticipation, listParticipants, setParticipation } from "../services/participants.js";
import { requireAuth, requireStudent } from "../middleware/auth.js";
import { listSelect, publicWhere } from "../services/kegiatan.js";
import { publicTrackSelect } from "../services/tracks.js";
import { addBookmark, removeBookmark } from "../services/bookmark.js";
import { getPublicPoster } from "../services/submission.js";

export const kegiatanRouter = Router();
export const categoryRouter = Router();

kegiatanRouter.get("/", async (req, res) => {
  const q = listQuery.parse(req.query);

  const where: Prisma.KegiatanWhereInput = {
    ...publicWhere(),
    jenis: q.jenis,
    ...(q.categoryId && { categoryId: q.categoryId }),
    ...(q.tingkat && { tingkat: q.tingkat }),
    ...(q.mode && { mode: q.mode }),
    ...(q.region && { region: q.region }),
    ...(q.tipePeserta && { tipePeserta: q.tipePeserta }),
    ...(q.fee === "free" && { fee: 0 }),
    ...(q.fee === "paid" && { fee: { gt: 0 } }),
    ...(q.q && {
      OR: [
        { title: { contains: q.q, mode: "insensitive" } },
        { organizer: { contains: q.q, mode: "insensitive" } },
      ],
    }),
  };
  if (q.deadlineBefore) {
    where.visibleUntil = { gte: new Date(), lte: q.deadlineBefore };
  }

  const orderBy: Prisma.KegiatanOrderByWithRelationInput[] =
    q.sort === "newest"
      ? [{ createdAt: "desc" }, { id: "asc" }]
      : [{ visibleUntil: "asc" }, { id: "asc" }];

  const [total, data] = await Promise.all([
    prisma.kegiatan.count({ where }),
    prisma.kegiatan.findMany({
      where,
      orderBy,
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      select: {
        ...listSelect,
        tracks: { orderBy: { createdAt: "asc" }, select: publicTrackSelect },
      },
    }),
  ]);

  res.json({
    data,
    meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) },
  });
});

kegiatanRouter.get("/:id", async (req, res) => {
  const item = await prisma.kegiatan.findFirst({
    where: { id: req.params.id, ...publicWhere() },
    select: {
      ...listSelect,
      registerUrl: true,
      speaker: true,
      announcementAt: true,
      requirements: true,
      timeline: true,
      guidebookUrl: true,
      // Cabang lomba tim (FR-45) untuk memilih cabang sebelum membuat atau bergabung ke lobby.
      tracks: {
        orderBy: { createdAt: "asc" },
        select: {
          ...publicTrackSelect,
          category: true, description: true, slotTim: true, guidebookUrl: true, requirements: true,
        },
      },
    },
  });
  if (!item) throw notFound("Kegiatan tidak ditemukan");

  // Lobby terbuka hanya relevan untuk lomba tim (FR-8).
  const lobbies =
    item.jenis === "LOMBA" && item.tipePeserta === "TIM"
      ? await prisma.lobby
          .findMany({
            where: { kegiatanId: item.id, status: { in: ["OPEN", "READY"] }, expiredSinceResponse: { lt: 3 } },
            orderBy: { createdAt: "desc" },
            take: 20,
            select: {
              id: true,
              teamName: true,
              slots: true,
              rolesNeeded: true,
              openRoles: true,
              track: { select: { id: true, name: true } },
              host: { select: { id: true, name: true, avatarUrl: true } },
              _count: { select: { members: { where: { status: "ACCEPTED" } } } },
            },
          })
          .then((rows) =>
            rows.map(({ _count, ...l }) => ({ ...l, filledSlots: _count.members })),
          )
      : [];

  // Lomba lama belum punya timeline (NULL); FE selalu menerima daftar.
  res.json({ data: { ...item, timeline: item.timeline ?? [], lobbies } });
});

// Poster lomba hasil pengajuan publik (FR-78). Hanya yang sudah tayang.
kegiatanRouter.get("/:id/poster", async (req, res) => {
  const file = await getPublicPoster(String(req.params.id));
  res.setHeader("content-type", file.mime);
  res.setHeader("cache-control", "public, max-age=3600");
  res.send(Buffer.from(file.data));
});

kegiatanRouter.post("/:id/bookmark", requireAuth, requireStudent, async (req, res) => {
  const kegiatanId = String(req.params.id);
  const { created, quota } = await addBookmark(req.user!.id, kegiatanId);
  res.status(created ? 201 : 200).json({ data: { kegiatanId, quota } });
});

kegiatanRouter.delete("/:id/bookmark", requireAuth, requireStudent, async (req, res) => {
  await removeBookmark(req.user!.id, String(req.params.id));
  res.status(204).end();
});

// Tab Participants (FR-54) dan tanda ikut lomba (FR-59).
kegiatanRouter.get("/:id/participants", requireAuth, requireStudent, async (req, res) => {
  const q = participantsQuery.parse(req.query);
  res.json(await listParticipants(String(req.params.id), q));
});

kegiatanRouter.put("/:id/participation", requireAuth, requireStudent, async (req, res) => {
  const { status } = participationInput.parse(req.body);
  const kegiatanId = String(req.params.id);
  await setParticipation(req.user!.id, kegiatanId, status);
  res.json({ data: { kegiatanId, status } });
});

kegiatanRouter.delete("/:id/participation", requireAuth, requireStudent, async (req, res) => {
  await clearParticipation(req.user!.id, String(req.params.id));
  res.status(204).end();
});

categoryRouter.get("/", async (_req, res) => {
  const data = await prisma.kegiatanCategory.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  res.json({ data });
});

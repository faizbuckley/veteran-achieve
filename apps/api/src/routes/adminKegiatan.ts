import { Router } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { badRequest, conflict, notFound, zodFields } from "../lib/errors.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  adminListQuery,
  kegiatanInput,
  pickEditable,
  publishInput,
  toDbData,
} from "../schemas/kegiatan.js";
import {
  createTrack,
  defaultTrackCreate,
  deleteTrack,
  listTracks,
  syncSoleTrack,
  trackInput,
  trackPatchInput,
  updateTrack,
} from "../services/tracks.js";

export const adminKegiatanRouter = Router();

adminKegiatanRouter.use(requireAuth, requireRole("ADMIN"));

adminKegiatanRouter.get("/", async (req, res) => {
  const q = adminListQuery.parse(req.query);
  const now = new Date();
  const where: Prisma.KegiatanWhereInput = {
    ...(q.jenis && { jenis: q.jenis }),
    ...(q.published && { published: q.published === "true" }),
    ...(q.status === "AKTIF" && { published: true, visibleUntil: { gte: now } }),
    ...(q.status === "DRAF" && { published: false, visibleUntil: { gte: now } }),
    ...(q.status === "SELESAI" && { visibleUntil: { lt: now } }),
    ...(q.q && {
      OR: [
        { title: { contains: q.q, mode: "insensitive" } },
        { organizer: { contains: q.q, mode: "insensitive" } },
      ],
    }),
  };
  const [total, data, perJenis] = await Promise.all([
    prisma.kegiatan.count({ where }),
    prisma.kegiatan.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      include: { category: { select: { id: true, name: true } }, _count: { select: { lobbies: true } } },
    }),
    // Jumlah per jenis untuk tab Lomba (n) dan Seminar (n) di Panel Admin.
    prisma.kegiatan.groupBy({ by: ["jenis"], _count: { _all: true } }),
  ]);
  const counts = { LOMBA: 0, SEMINAR: 0 };
  for (const row of perJenis) counts[row.jenis] = row._count._all;
  res.json({
    data: data.map((item) => ({ ...item, timeline: item.timeline ?? [] })),
    meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit), counts },
  });
});

adminKegiatanRouter.get("/:id", async (req, res) => {
  const item = await prisma.kegiatan.findUnique({
    where: { id: req.params.id },
    include: { category: { select: { id: true, name: true } } },
  });
  if (!item) throw notFound();
  res.json({ data: { ...item, timeline: item.timeline ?? [] } });
});

async function assertCategoryExists(categoryId: number | null) {
  if (categoryId == null) return;
  const exists = await prisma.kegiatanCategory.findUnique({ where: { id: categoryId } });
  if (!exists) throw badRequest("Kategori tidak ditemukan", { categoryId: "Kategori tidak ditemukan" });
}

adminKegiatanRouter.post("/", async (req, res) => {
  const input = kegiatanInput.parse(req.body);
  const data = toDbData(input);

  if (data.visibleUntil.getTime() <= Date.now()) {
    const field = input.jenis === "LOMBA" ? "deadline" : "startsAt";
    throw badRequest("Tanggal harus di masa depan", { [field]: "Harus di masa depan" });
  }
  await assertCategoryExists(data.categoryId);

  const created = await prisma.kegiatan.create({
    data: {
      ...data,
      published: false,
      createdById: req.user!.id,
      // Lomba langsung punya satu cabang default (FR-79), sama seperti hasil migrasi.
      ...(data.jenis === "LOMBA" && { tracks: { create: [defaultTrackCreate(data)] } }),
    },
  });
  res.status(201).json({ data: created });
});

adminKegiatanRouter.patch("/:id", async (req, res) => {
  const existing = await prisma.kegiatan.findUnique({ where: { id: req.params.id } });
  if (!existing) throw notFound();

  if (req.body?.jenis && req.body.jenis !== existing.jenis) {
    throw badRequest("Jenis kegiatan tidak bisa diubah", { jenis: "Tidak bisa diubah" });
  }

  // Gabungkan record lama dengan perubahan, lalu validasi ulang secara utuh.
  const merged = { ...pickEditable(existing), ...req.body, jenis: existing.jenis };
  const input = kegiatanInput.parse(merged);
  const data = toDbData(input);
  await assertCategoryExists(data.categoryId);

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.kegiatan.update({ where: { id: existing.id }, data });
    // Lomba yang hanya punya satu cabang ikut batas anggota dan biaya dari lomba.
    await syncSoleTrack(tx, row.id, row);
    return row;
  });
  res.json({ data: updated });
});

// Cabang lomba tim (FR-45, FR-79). Lomba individu dan seminar tidak punya cabang.
adminKegiatanRouter.get("/:id/tracks", async (req, res) => {
  res.json({ data: await listTracks(req.params.id) });
});

adminKegiatanRouter.post("/:id/tracks", async (req, res) => {
  const input = trackInput.parse(req.body);
  const track = await createTrack(req.params.id, input);
  res.status(201).json({ data: track });
});

adminKegiatanRouter.patch("/:id/tracks/:trackId", async (req, res) => {
  const patch = trackPatchInput.parse(req.body);
  const track = await updateTrack(req.params.id, req.params.trackId, patch);
  res.json({ data: track });
});

adminKegiatanRouter.delete("/:id/tracks/:trackId", async (req, res) => {
  await deleteTrack(req.params.id, req.params.trackId);
  res.status(204).end();
});

adminKegiatanRouter.post("/:id/publish", async (req, res) => {
  const parsed = publishInput.safeParse(req.body);
  if (!parsed.success) throw badRequest("Input tidak valid", zodFields(parsed.error));

  const existing = await prisma.kegiatan.findUnique({ where: { id: req.params.id } });
  if (!existing) throw notFound();

  if (parsed.data.published && existing.visibleUntil.getTime() <= Date.now()) {
    throw conflict("Kegiatan sudah lewat waktu, ubah tanggalnya sebelum dipublikasikan");
  }
  // Lomba lama bisa belum punya kolom wajib PRD v0.9; jangan tayang setengah jadi.
  if (parsed.data.published) {
    const complete = kegiatanInput.safeParse(pickEditable(existing));
    if (!complete.success) {
      const missing = Object.keys(zodFields(complete.error)).join(", ");
      throw conflict(`Lengkapi dulu sebelum dipublikasikan: ${missing}`);
    }
  }

  const updated = await prisma.kegiatan.update({
    where: { id: existing.id },
    data: { published: parsed.data.published },
  });
  res.json({ data: updated });
});

adminKegiatanRouter.delete("/:id", async (req, res) => {
  const existing = await prisma.kegiatan.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { lobbies: true } } },
  });
  if (!existing) throw notFound();
  if (existing._count.lobbies > 0) {
    throw conflict("Kegiatan sudah punya lobby, batalkan publikasi saja");
  }
  await prisma.kegiatan.delete({ where: { id: existing.id } });
  res.status(204).end();
});

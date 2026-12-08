// Cabang lomba (FR-79): setiap cabang punya batas anggota tim sendiri. Lobby melekat ke satu cabang.
// Lomba tanpa cabang punya satu cabang default bernama sama dengan lomba.
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { badRequest, conflict, notFound } from "../lib/errors.js";

type Db = Prisma.TransactionClient | typeof prisma;

// Batas anggota per cabang 1 sampai 10 (FR-45).
const MEMBER_MIN = 1;
const MEMBER_MAX = 10;

const trackFields = z.object({
  name: z.string().trim().min(1, "Nama cabang wajib diisi").max(80),
  category: z.string().trim().max(60).nullish(),
  description: z.string().trim().max(500).optional(),
  minMembers: z.number().int().min(MEMBER_MIN).max(MEMBER_MAX),
  maxMembers: z.number().int().min(MEMBER_MIN).max(MEMBER_MAX),
  slotTim: z.number().int().min(2).max(MEMBER_MAX).nullish(),
  fee: z.number().int().min(0).default(0),
  prizePool: z.number().int().min(0).nullish(),
  guidebookUrl: z.url().nullish(),
});

export const trackInput = trackFields.refine((v) => v.minMembers <= v.maxMembers, {
  message: "Minimal anggota tidak boleh lebih besar dari maksimal",
  path: ["minMembers"],
});

export const trackPatchInput = trackFields.partial();

const trackSelect = {
  id: true, name: true, category: true, description: true, minMembers: true, maxMembers: true,
  slotTim: true, fee: true, prizePool: true, guidebookUrl: true,
} satisfies Prisma.KegiatanTrackSelect;

// Cabang yang tampil ke publik (kartu dan detail lomba). Tidak memuat data internal.
export const publicTrackSelect = {
  id: true, name: true, mode: true, region: true, deadline: true, registerUrl: true,
  minMembers: true, maxMembers: true, fee: true, prizePool: true,
} satisfies Prisma.KegiatanTrackSelect;

// Lomba yang menjadi sumber cabang default (kolom dari tabel Kegiatan).
export type EventForTrack = {
  title: string;
  teamSizeMin: number | null;
  teamSizeMax: number | null;
  fee: number;
  prizePool: number | null;
  guidebookUrl: string | null;
};

const defaultTrackOf = (event: EventForTrack) => ({
  name: event.title,
  description: "",
  minMembers: event.teamSizeMin ?? 2,
  maxMembers: event.teamSizeMax ?? 2,
  fee: event.fee,
  prizePool: event.prizePool,
  guidebookUrl: event.guidebookUrl,
});

// Dipakai saat lomba dibuat admin: langsung punya satu cabang default.
export const defaultTrackCreate = (event: EventForTrack) => defaultTrackOf(event);

// Cabang default dibuat bila lomba belum punya cabang sama sekali (data lama atau lomba yang dibuat sebelum cabang ada).
// Upsert pada (kegiatanId, name) supaya dua lobby bersamaan tidak saling bertabrakan.
async function ensureDefaultTrack(db: Db, kegiatanId: string, event: EventForTrack) {
  return db.kegiatanTrack.upsert({
    where: { kegiatanId_name: { kegiatanId, name: event.title } },
    update: {},
    create: { kegiatanId, ...defaultTrackOf(event) },
    select: { id: true, minMembers: true, maxMembers: true },
  });
}

// Cabang yang dipakai lobby baru (FR-79). Lomba dengan satu cabang memakainya otomatis; lomba dengan
// beberapa cabang wajib memilih.
export async function resolveTrack(db: Db, kegiatanId: string, trackId: string | undefined, event: EventForTrack) {
  const tracks = await db.kegiatanTrack.findMany({
    where: { kegiatanId },
    select: { id: true, minMembers: true, maxMembers: true },
    take: 2,
  });
  if (trackId) {
    const found = tracks.find((t) => t.id === trackId);
    if (!found) throw badRequest("Input tidak valid", { trackId: "Cabang tidak ada di lomba ini" });
    return found;
  }
  if (tracks.length === 1) return tracks[0];
  if (tracks.length > 1) throw badRequest("Input tidak valid", { trackId: "Pilih cabang lomba ini" });
  return ensureDefaultTrack(db, kegiatanId, event);
}

// Sinkron dari admin: lomba yang hanya punya satu cabang ikut memakai batas anggota dari lomba.
export async function syncSoleTrack(
  db: Db,
  kegiatanId: string,
  sizes: { teamSizeMin: number | null; teamSizeMax: number | null; fee: number; prizePool: number | null; guidebookUrl: string | null },
) {
  const tracks = await db.kegiatanTrack.findMany({ where: { kegiatanId }, select: { id: true }, take: 2 });
  if (tracks.length !== 1) return;
  await db.kegiatanTrack.update({
    where: { id: tracks[0].id },
    data: {
      minMembers: sizes.teamSizeMin ?? 2,
      maxMembers: sizes.teamSizeMax ?? 2,
      fee: sizes.fee,
      prizePool: sizes.prizePool,
      guidebookUrl: sizes.guidebookUrl,
    },
  });
}

async function requireTrackableEvent(kegiatanId: string) {
  const event = await prisma.kegiatan.findUnique({
    where: { id: kegiatanId },
    select: { jenis: true, tipePeserta: true },
  });
  if (!event) throw notFound("Lomba tidak ditemukan");
  if (event.jenis !== "LOMBA" || event.tipePeserta !== "TIM") {
    throw badRequest("Cabang hanya untuk lomba tim");
  }
}

export async function listTracks(kegiatanId: string) {
  return prisma.kegiatanTrack.findMany({
    where: { kegiatanId },
    orderBy: { createdAt: "asc" },
    select: { ...trackSelect, _count: { select: { lobbies: true } } },
  });
}

export async function createTrack(kegiatanId: string, input: z.output<typeof trackInput>) {
  await requireTrackableEvent(kegiatanId);
  try {
    return await prisma.kegiatanTrack.create({
      data: { kegiatanId, ...input },
      select: trackSelect,
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") throw conflict("Nama cabang sudah dipakai di lomba ini");
    throw err;
  }
}

export async function updateTrack(kegiatanId: string, trackId: string, patch: z.output<typeof trackPatchInput>) {
  const track = await prisma.kegiatanTrack.findFirst({
    where: { id: trackId, kegiatanId },
    select: { minMembers: true, maxMembers: true },
  });
  if (!track) throw notFound("Cabang tidak ditemukan");
  const min = patch.minMembers ?? track.minMembers;
  const max = patch.maxMembers ?? track.maxMembers;
  if (min > max) throw badRequest("Input tidak valid", { minMembers: "Minimal anggota tidak boleh lebih besar dari maksimal" });
  // Lobby yang masih aktif sudah memakai slot sesuai batas lama; batas baru tidak boleh di bawahnya.
  if (patch.maxMembers !== undefined) {
    const biggest = await prisma.lobby.aggregate({
      where: { trackId, status: { not: "DISBANDED" } },
      _max: { slots: true },
    });
    if ((biggest._max.slots ?? 0) > max) {
      throw conflict(`Ada lobby aktif dengan ${biggest._max.slots} anggota. Maksimal cabang tidak bisa diturunkan di bawah itu.`);
    }
  }
  try {
    return await prisma.kegiatanTrack.update({ where: { id: trackId }, data: patch, select: trackSelect });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") throw conflict("Nama cabang sudah dipakai di lomba ini");
    throw err;
  }
}

export async function deleteTrack(kegiatanId: string, trackId: string) {
  const track = await prisma.kegiatanTrack.findFirst({
    where: { id: trackId, kegiatanId },
    select: { _count: { select: { lobbies: true } } },
  });
  if (!track) throw notFound("Cabang tidak ditemukan");
  if (track._count.lobbies > 0) throw conflict("Cabang sudah dipakai lobby dan tidak bisa dihapus");
  await prisma.kegiatanTrack.delete({ where: { id: trackId } });
}

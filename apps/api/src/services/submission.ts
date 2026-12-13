// Pengajuan lomba dari publik (FR-78): simpan, kirim konfirmasi email, lalu admin meninjau.
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { env } from "../lib/env.js";
import { type Prisma } from "@prisma/client";
import { AppError, badRequest, conflict, notFound, zodFields } from "../lib/errors.js";
import { sendMail } from "../lib/mail.js";
import { MAX_PHOTO_BYTES, MIME, sniffKind } from "../lib/uploads.js";
import { kegiatanInput, toDbData } from "../schemas/kegiatan.js";
import type { SubmissionInput, SubmissionListQuery } from "../schemas/submission.js";

export const SUBMISSION_EMAIL_LIMIT = 3;
export const SUBMISSION_EMAIL_WINDOW_MS = 24 * 60 * 60 * 1000;
export const CONFIRM_TTL_MS = 24 * 60 * 60 * 1000;
export const RESUBMIT_TTL_MS = 30 * 24 * 60 * 60 * 1000;

// Token acak 32 byte. Yang disimpan hanya hash-nya, jadi kebocoran database tidak membuka tautan.
export function newToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Berkas poster dari unggahan baru, atau poster lama saat ajukan ulang.
export type PosterFile = { buffer: Buffer; size: number };

export function posterErrors(poster: PosterFile | undefined): Record<string, string> {
  if (!poster) return {};
  const kind = sniffKind(poster.buffer);
  if (kind !== "png" && kind !== "jpg") return { poster: "Format harus JPG atau PNG." };
  if (poster.size > MAX_PHOTO_BYTES) return { poster: "File lebih dari 2 MB. Kompres dulu." };
  return {};
}

export async function createSubmission(
  input: SubmissionInput,
  poster: PosterFile | undefined,
  ip: string | undefined,
) {
  const errors = posterErrors(poster);
  if (Object.keys(errors).length > 0) throw badRequest("Berkas tidak valid", errors);

  const since = new Date(Date.now() - SUBMISSION_EMAIL_WINDOW_MS);
  const recent = await prisma.competitionSubmission.count({
    where: { workEmail: input.workEmail, createdAt: { gte: since } },
  });
  if (recent >= SUBMISSION_EMAIL_LIMIT) {
    throw new AppError(429, "RATE_LIMITED", "Email ini sudah mengirim 3 pengajuan dalam 24 jam");
  }

  const token = newToken();
  const created = await prisma.competitionSubmission.create({
    data: {
      firstName: input.firstName,
      lastName: input.lastName,
      company: input.company,
      organization: input.organization ?? null,
      workEmail: input.workEmail,
      phone: input.phone,
      title: input.title,
      organizer: input.organizer,
      tingkat: input.tingkat,
      description: input.description,
      registrationOpenAt: new Date(input.registrationOpenAt),
      announcementAt: new Date(input.announcementAt),
      timeline: input.timeline.length > 0 ? input.timeline : undefined,
      instagramUrl: input.instagramUrl ?? null,
      emailTokenHash: hashToken(token),
      emailTokenExpiresAt: new Date(Date.now() + CONFIRM_TTL_MS),
      ipAddress: ip ?? null,
      tracks: {
        create: input.tracks.map((track) => ({
          name: track.name,
          category: track.category ?? null,
          description: track.description,
          requirements: track.requirements,
          minMembers: track.minMembers,
          maxMembers: track.maxMembers,
          slotTim: track.slotTim ?? null,
          fee: track.fee,
          prizePool: track.prizePool ?? null,
          mode: track.mode,
          region: track.region ?? null,
          deadline: new Date(track.deadline),
          registerUrl: track.registerUrl,
          guidebookUrl: track.guidebookUrl ?? null,
        })),
      },
      ...(poster && {
        files: {
          create: [{ mime: MIME[sniffKind(poster.buffer)!], size: poster.size, data: Buffer.from(poster.buffer) }],
        },
      }),
    },
    select: { id: true, status: true, workEmail: true, title: true },
  });

  // Kegagalan kirim email tidak membatalkan pengajuan; pengaju bisa minta ulang lewat CS.
  try {
    await sendMail({
      to: created.workEmail,
      subject: "Konfirmasi pengajuan lomba Veteran Achieve",
      text: [
        `Terima kasih sudah mengajukan lomba "${created.title}".`,
        "Klik tautan berikut untuk mengonfirmasi email kerja kamu. Tautan berlaku 24 jam:",
        `${env.WEB_ORIGIN}/submit/konfirmasi/${token}`,
        "",
        "Kalau kamu tidak merasa mengajukan lomba ini, abaikan email ini.",
      ].join("\n"),
    });
  } catch (err) {
    console.error("Email konfirmasi pengajuan gagal dikirim", err);
  }

  return { id: created.id, status: created.status };
}

// Konfirmasi lewat tautan di email. Tautan yang sudah dipakai tetap dijawab 200 (tanpa efek lagi).
export async function confirmSubmission(token: string) {
  const row = await prisma.competitionSubmission.findUnique({
    where: { emailTokenHash: hashToken(token) },
    select: { id: true, status: true, emailTokenExpiresAt: true },
  });
  if (!row) throw notFound("Tautan konfirmasi tidak dikenal");
  if (row.status !== "MENUNGGU_KONFIRMASI_EMAIL") return { id: row.id, status: row.status };
  if (row.emailTokenExpiresAt.getTime() < Date.now()) {
    throw new AppError(410, "GONE", "Tautan konfirmasi sudah kedaluwarsa. Ajukan lomba lagi.");
  }
  // Pembaruan bersyarat: dua klik bersamaan hanya mengubah satu baris.
  await prisma.competitionSubmission.updateMany({
    where: { id: row.id, status: "MENUNGGU_KONFIRMASI_EMAIL" },
    data: { status: "MENUNGGU" },
  });
  return { id: row.id, status: "MENUNGGU" as const };
}

// Data pengajuan lama untuk form ajukan ulang. Isi poster tidak ikut; cukup tanda ada atau tidak.
export async function getResubmitDraft(token: string) {
  const row = await findByResubmitToken(token);
  return {
    firstName: row.firstName,
    lastName: row.lastName,
    company: row.company,
    organization: row.organization,
    workEmail: row.workEmail,
    phone: row.phone,
    title: row.title,
    organizer: row.organizer,
    tingkat: row.tingkat,
    description: row.description,
    registrationOpenAt: row.registrationOpenAt.toISOString(),
    announcementAt: row.announcementAt.toISOString(),
    timeline: row.timeline ?? [],
    instagramUrl: row.instagramUrl,
    hasPoster: row.files.length > 0,
    tracks: row.tracks.map((t) => ({
      name: t.name,
      category: t.category,
      description: t.description,
      requirements: t.requirements,
      minMembers: t.minMembers,
      maxMembers: t.maxMembers,
      slotTim: t.slotTim,
      fee: t.fee,
      prizePool: t.prizePool,
      mode: t.mode,
      region: t.region,
      deadline: t.deadline.toISOString(),
      registerUrl: t.registerUrl,
      guidebookUrl: t.guidebookUrl,
    })),
  };
}

async function findByResubmitToken(token: string) {
  const row = await prisma.competitionSubmission.findUnique({
    where: { resubmitTokenHash: hashToken(token) },
    include: { tracks: true, files: { select: { id: true, mime: true, size: true, data: true }, take: 1 } },
  });
  if (!row) throw notFound("Tautan ajukan ulang tidak dikenal");
  if (!row.resubmitTokenExpiresAt || row.resubmitTokenExpiresAt.getTime() < Date.now()) {
    throw new AppError(410, "GONE", "Tautan ajukan ulang sudah kedaluwarsa");
  }
  return row;
}

// Ajukan ulang dari tautan penolakan. Pengajuan lama tetap tersimpan; tautannya hangus setelah dipakai.
export async function resubmit(
  token: string,
  input: SubmissionInput,
  poster: PosterFile | undefined,
  ip: string | undefined,
) {
  const original = await findByResubmitToken(token);
  const old = original.files[0];
  const reuse: PosterFile | undefined =
    poster ?? (old ? { buffer: Buffer.from(old.data), size: old.size } : undefined);
  const created = await createSubmission(input, reuse, ip);
  await prisma.competitionSubmission.update({
    where: { id: original.id },
    data: { resubmitTokenHash: null, resubmitTokenExpiresAt: null },
  });
  return created;
}

// --- Tinjauan admin (FR-36, FR-78) ---

const REVIEWABLE = ["MENUNGGU", "DISETUJUI", "DITOLAK"] as const;

// Admin hanya melihat pengajuan yang sudah dikonfirmasi email. Yang belum tidak terlihat sama sekali.
export async function listSubmissions(query: SubmissionListQuery) {
  const where: Prisma.CompetitionSubmissionWhereInput = {
    status: query.status ?? { in: [...REVIEWABLE] },
    ...(query.q && {
      OR: [
        { title: { contains: query.q, mode: "insensitive" } },
        { company: { contains: query.q, mode: "insensitive" } },
        { workEmail: { contains: query.q.toLowerCase(), mode: "insensitive" } },
      ],
    }),
  };
  const [total, rows] = await Promise.all([
    prisma.competitionSubmission.count({ where }),
    prisma.competitionSubmission.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: {
        id: true, status: true, title: true, organizer: true, company: true, workEmail: true,
        createdAt: true, reviewedAt: true, rejectReason: true, _count: { select: { tracks: true } },
      },
    }),
  ]);
  const data = rows.map(({ _count, ...row }) => ({ ...row, trackCount: _count.tracks }));
  return {
    data,
    meta: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) },
  };
}

// Detail untuk admin. IP tidak ikut; lomba yang mirip ditandai, tidak memblokir persetujuan.
export async function getSubmission(id: string) {
  const row = await prisma.competitionSubmission.findUnique({
    where: { id },
    include: {
      tracks: { orderBy: { id: "asc" } },
      files: { select: { id: true }, take: 1 },
      kegiatan: { select: { id: true } },
    },
  });
  if (!row || row.status === "MENUNGGU_KONFIRMASI_EMAIL") throw notFound("Pengajuan tidak ditemukan");

  const similar = await prisma.kegiatan.findMany({
    where: {
      jenis: "LOMBA",
      OR: [
        { title: { contains: row.title, mode: "insensitive" } },
        { registerUrl: { in: row.tracks.map((t) => t.registerUrl) } },
      ],
    },
    select: { id: true, title: true, registerUrl: true, published: true, visibleUntil: true },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const {
    emailTokenHash: _emailHash, emailTokenExpiresAt: _emailExpiry,
    resubmitTokenHash: _resubmitHash, resubmitTokenExpiresAt: _resubmitExpiry,
    ipAddress: _ip, files, kegiatan, ...rest
  } = row;
  return { ...rest, hasPoster: files.length > 0, kegiatanId: kegiatan?.id ?? null, similar };
}

// Data pengajuan dipetakan ke aturan lomba FR-45 sebagai ringkasan. Cabang pertama menjadi acuan
// format, wilayah, biaya, dan tautan; deadline lomba = deadline paling akhir di antara cabang.
type SubmissionWithTracks = Prisma.CompetitionSubmissionGetPayload<{ include: { tracks: true } }>;

function toKegiatanInput(row: SubmissionWithTracks, categoryId: number) {
  const [first] = row.tracks;
  // Cabang individu (maksimal 1) tidak ikut menentukan batas minimal tim; kalau dihitung, minimal jadi 1.
  const teamTracks = row.tracks.filter((t) => t.maxMembers > 1);
  const tim = teamTracks.length > 0;
  const deadline = new Date(Math.max(...row.tracks.map((t) => t.deadline.getTime())));
  return {
    jenis: "LOMBA" as const,
    title: row.title,
    organizer: row.organizer,
    description: row.description,
    mode: first.mode,
    fee: first.fee,
    registerUrl: first.registerUrl,
    categoryId,
    tingkat: row.tingkat,
    registrationOpenAt: row.registrationOpenAt,
    deadline,
    announcementAt: row.announcementAt,
    tipePeserta: tim ? ("TIM" as const) : ("INDIVIDU" as const),
    teamSizeMin: tim ? Math.min(...teamTracks.map((t) => t.minMembers)) : undefined,
    teamSizeMax: tim ? Math.max(...row.tracks.map((t) => t.maxMembers)) : undefined,
    region: first.region,
    requirements: row.tracks.map((t) => `${t.name}: ${t.requirements}`).join("\n"),
    timeline: (row.timeline as { label: string; date: string }[] | null) ?? [],
    guidebookUrl: first.guidebookUrl,
    prizePool: first.prizePool,
  };
}

// Pengajuan bukan lagi MENUNGGU (sudah diproses) atau belum dikonfirmasi email.
async function notReviewable(id: string): Promise<never> {
  const row = await prisma.competitionSubmission.findUnique({ where: { id }, select: { status: true } });
  if (!row) throw notFound("Pengajuan tidak ditemukan");
  if (row.status === "MENUNGGU_KONFIRMASI_EMAIL") throw conflict("Pengajuan belum dikonfirmasi email pengaju");
  throw conflict("Pengajuan ini sudah diproses");
}

// Persetujuan: satu transaksi. Klaim status bersyarat, jadi dua admin yang menyetujui bersamaan
// tidak bisa membuat lomba dua kali.
export async function approveSubmission(id: string, adminId: string, categoryId: number) {
  const result = await prisma.$transaction(async (tx) => {
    const claimed = await tx.competitionSubmission.updateMany({
      where: { id, status: "MENUNGGU" },
      data: { status: "DISETUJUI", reviewedById: adminId, reviewedAt: new Date() },
    });
    if (claimed.count === 0) return notReviewable(id);

    const row = await tx.competitionSubmission.findUniqueOrThrow({
      where: { id },
      include: { tracks: { orderBy: { id: "asc" } }, files: { select: { id: true }, take: 1 } },
    });
    const parsed = kegiatanInput.safeParse(toKegiatanInput(row, categoryId));
    if (!parsed.success) {
      const missing = Object.keys(zodFields(parsed.error)).join(", ");
      throw conflict(`Lengkapi dulu sebelum disetujui: ${missing}`);
    }

    const kegiatan = await tx.kegiatan.create({
      data: {
        ...toDbData(parsed.data),
        published: true,
        createdById: adminId,
        submissionId: id,
        tracks: {
          create: row.tracks.map((t) => ({
            name: t.name,
            category: t.category,
            description: t.description,
            requirements: t.requirements,
            minMembers: t.minMembers,
            maxMembers: t.maxMembers,
            slotTim: t.slotTim,
            fee: t.fee,
            prizePool: t.prizePool,
            mode: t.mode,
            region: t.region,
            deadline: t.deadline,
            registerUrl: t.registerUrl,
            guidebookUrl: t.guidebookUrl,
          })),
        },
      },
      select: { id: true },
    });
    if (row.files.length > 0) {
      await tx.kegiatan.update({ where: { id: kegiatan.id }, data: { posterUrl: `/api/kegiatan/${kegiatan.id}/poster` } });
    }
    return { kegiatanId: kegiatan.id, title: row.title, workEmail: row.workEmail };
  });

  try {
    await sendMail({
      to: result.workEmail,
      subject: "Lomba kamu sudah tayang di Veteran Achieve",
      text: `Lomba "${result.title}" sudah disetujui dan tayang. Lihat di ${env.WEB_ORIGIN}/kegiatan/${result.kegiatanId}`,
    });
  } catch (err) {
    console.error("Email persetujuan pengajuan gagal dikirim", err);
  }
  return { kegiatanId: result.kegiatanId };
}

// Penolakan wajib alasan. Pengaju mendapat tautan ajukan ulang yang berlaku 30 hari.
export async function rejectSubmission(id: string, adminId: string, reason: string) {
  const token = newToken();
  const claimed = await prisma.competitionSubmission.updateMany({
    where: { id, status: "MENUNGGU" },
    data: {
      status: "DITOLAK",
      rejectReason: reason,
      reviewedById: adminId,
      reviewedAt: new Date(),
      resubmitTokenHash: hashToken(token),
      resubmitTokenExpiresAt: new Date(Date.now() + RESUBMIT_TTL_MS),
    },
  });
  if (claimed.count === 0) return notReviewable(id);

  const row = await prisma.competitionSubmission.findUniqueOrThrow({
    where: { id },
    select: { workEmail: true, title: true },
  });
  try {
    await sendMail({
      to: row.workEmail,
      subject: "Pengajuan lomba belum bisa kami tayangkan",
      text: [
        `Pengajuan lomba "${row.title}" belum bisa kami tayangkan.`,
        `Alasan: ${reason}`,
        "",
        "Kamu bisa mengajukan ulang dengan data yang sudah terisi (berlaku 30 hari):",
        `${env.WEB_ORIGIN}/submit/ajukan-ulang/${token}`,
      ].join("\n"),
    });
  } catch (err) {
    console.error("Email penolakan pengajuan gagal dikirim", err);
  }
  return { status: "DITOLAK" as const };
}

// Poster lomba hasil pengajuan yang sudah tayang. Lomba buatan admin tidak punya berkas di sini.
export async function getPublicPoster(kegiatanId: string) {
  const kegiatan = await prisma.kegiatan.findFirst({
    where: { id: kegiatanId, published: true, submissionId: { not: null } },
    select: { submission: { select: { files: { select: { mime: true, data: true }, take: 1 } } } },
  });
  const file = kegiatan?.submission?.files[0];
  if (!file) throw notFound("Poster tidak ditemukan");
  return file;
}

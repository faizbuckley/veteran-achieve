// Pendaftaran mentor: pengajuan (FR-23), berkas (FR-50), dan keputusan admin (FR-36, FR-70).
import { type Prisma, type Role } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { conflict, notFound } from "../lib/errors.js";
import { MAX_PHOTO_BYTES, MIME, sniffKind } from "../lib/uploads.js";
import {
  type ApproveInput, type MentorApplicationInput, TIME_SLOTS,
} from "../schemas/mentor.js";
import type { z } from "zod";
import type { applicationListQuery } from "../schemas/mentor.js";
import { mailApplicationApproved, mailApplicationReceived, mailApplicationRejected } from "./mentor-mail.js";

export type Files = { photo?: Express.Multer.File; cv?: Express.Multer.File; proof?: Express.Multer.File };

// Aturan berkas (FE: apply-mentor/validation.ts). Jenis dicek dari isinya, bukan tipe klien.
export function fileErrors(files: Files, proofLink: string): Record<string, string> {
  const errors: Record<string, string> = {};
  if (files.photo) {
    const kind = sniffKind(files.photo.buffer);
    if (kind !== "png" && kind !== "jpg") errors.photo = "Format harus JPG atau PNG.";
    else if (files.photo.size > MAX_PHOTO_BYTES) errors.photo = "File lebih dari 2 MB. Kompres dulu fotonya.";
  }
  if (files.cv && sniffKind(files.cv.buffer) !== "pdf") errors.cv = "Format harus PDF.";
  if (files.proof && sniffKind(files.proof.buffer) !== "pdf") errors.proof = "Format bukti harus PDF.";
  // Tautan portofolio boleh menggantikan CV; tautan bukti boleh menggantikan berkas bukti.
  if (!files.cv && !proofLink) errors.cv = "Unggah CV (PDF) atau isi tautan portofolio di langkah 2.";
  if (!files.proof && !proofLink) errors.proof = "Unggah bukti prestasi atau isi tautan di bawah.";
  return errors;
}

export async function createApplication(
  input: MentorApplicationInput,
  files: Files,
  userId: string | null,
) {
  const waiting = await prisma.mentorApplication.findFirst({
    where: { email: input.email.toLowerCase(), status: "PENDING" },
    select: { id: true },
  });
  if (waiting) throw conflict("Pengajuan dengan email ini masih menunggu verifikasi admin");

  const isUpnvj = input.status === "upnvj";
  const working = input.status === "working";
  const created = await prisma.mentorApplication.create({
    data: {
      userId,
      email: input.email.toLowerCase(),
      fullName: input.fullName,
      gender: input.gender || null,
      whatsapp: input.whatsapp,
      currentStatus: working ? "BEKERJA" : "MAHASISWA",
      jobRole: working ? input.jobRole : null,
      company: working ? input.company : null,
      campusName: isUpnvj ? "UPN Veteran Jakarta" : input.status === "other" ? input.campusName : null,
      semester: input.status === "other" ? Number(input.semester) : null,
      nim: isUpnvj ? input.nim : null,
      campusEmail: isUpnvj ? input.campusEmail.toLowerCase() : null,
      fields: input.fields,
      motivation: input.motivation,
      achievements: [{ title: input.achievements, evidenceUrl: input.proofLink || null }],
      availability:
        input.availability ||
        `${input.days.join(", ")} · ${input.timeSlot ? TIME_SLOTS[input.timeSlot] : ""}`,
      meetUrl: input.meetUrl,
      portfolioUrl: input.proofLink || null,
      consent: true,
    },
    select: { id: true },
  });

  // Berkas disimpan di tabel MentorFile, terhubung ke pengajuan ini.
  const rows = (Object.entries(files) as [keyof Files, Express.Multer.File | undefined][])
    .filter((entry): entry is [keyof Files, Express.Multer.File] => entry[1] !== undefined)
    .map(([name, file]) => {
      const kind = sniffKind(file.buffer)!;
      return {
        applicationId: created.id,
        kind: KIND_OF[name],
        mime: MIME[kind],
        size: file.size,
        data: Buffer.from(file.buffer),
      };
    });
  if (rows.length > 0) await prisma.mentorFile.createMany({ data: rows });
  await mailApplicationReceived({ email: input.email, fullName: input.fullName, fields: input.fields, userId });
  return { id: created.id, status: "PENDING" as const };
}

const KIND_OF = { photo: "PHOTO", cv: "CV", proof: "PROOF" } as const;

// Tampilan admin: berkas ditandai ada atau tidak; isi berkas tidak ikut.
type AppRow = { files: { kind: "PHOTO" | "CV" | "PROOF" }[] };
const withFileFlags = <T extends AppRow>({ files, ...rest }: T) => ({
  ...rest,
  files: {
    photo: files.some((f) => f.kind === "PHOTO"),
    cv: files.some((f) => f.kind === "CV"),
    proof: files.some((f) => f.kind === "PROOF"),
  },
});

const summarySelect = {
  id: true,
  createdAt: true,
  status: true,
  fullName: true,
  email: true,
  whatsapp: true,
  currentStatus: true,
  campusName: true,
  company: true,
  jobRole: true,
  fields: true,
  tier: true,
  weeklyQuota: true,
  reviewNote: true,
  files: { select: { kind: true } },
  userId: true,
} satisfies Prisma.MentorApplicationSelect;

export async function listApplications(query: z.infer<typeof applicationListQuery>) {
  const where: Prisma.MentorApplicationWhereInput = {
    ...(query.status && { status: query.status }),
    ...(query.q && {
      OR: [
        { fullName: { contains: query.q, mode: "insensitive" } },
        { email: { contains: query.q, mode: "insensitive" } },
        { campusEmail: { contains: query.q, mode: "insensitive" } },
      ],
    }),
  };
  const [total, rows] = await Promise.all([
    prisma.mentorApplication.count({ where }),
    prisma.mentorApplication.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: summarySelect,
    }),
  ]);
  return {
    data: rows.map(withFileFlags),
    meta: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) },
  };
}

export async function getApplication(id: string) {
  const row = await prisma.mentorApplication.findUnique({
    where: { id },
    select: { ...summarySelect, motivation: true, achievements: true, availability: true, meetUrl: true, portfolioUrl: true, nim: true, campusEmail: true, semester: true, gender: true, reason: true },
  });
  if (!row) throw notFound("Pengajuan tidak ditemukan");
  return withFileFlags(row);
}

// Berkas untuk admin: dicari berdasarkan pengajuan dan jenis, bukan dari input klien.
export async function getFile(id: string, kind: "photo" | "cv" | "proof") {
  const file = await prisma.mentorFile.findUnique({
    where: { applicationId_kind: { applicationId: id, kind: KIND_OF[kind] } },
    select: { data: true, mime: true },
  });
  if (!file) throw notFound("Berkas tidak ada");
  return file;
}

// FR-36 + FR-70: setujui, tetapkan tier dan kuota, lalu jadikan mentor bila akunnya sudah ada.
export async function approveApplication(id: string, input: ApproveInput) {
  const { result, mail } = await prisma.$transaction(async (tx) => {
    // Pembaruan bersyarat: hanya satu admin yang bisa memproses pengajuan yang sama.
    const { count } = await tx.mentorApplication.updateMany({
      where: { id, status: "PENDING" },
      data: {
        status: "APPROVED", tier: input.tier, weeklyQuota: input.weeklyQuota, reviewedAt: new Date(),
        reason: input.reason ?? null,
      },
    });
    if (count === 0) {
      const exists = await tx.mentorApplication.findUnique({ where: { id }, select: { id: true } });
      if (!exists) throw notFound("Pengajuan tidak ditemukan");
      throw conflict("Pengajuan ini sudah diproses");
    }

    const app = await tx.mentorApplication.findUniqueOrThrow({ where: { id } });
    // Peran mentor menempel ke akun yang dipakai login: mahasiswa UPNVJ ke akun kampus (akun yang
    // mengajukan, atau email kampus di form), mentor eksternal ke email Google di form.
    // Email pribadi mahasiswa UPNVJ hanya tujuan kabar (FR-92, FR-85), bukan akun login.
    const account = await tx.user.findFirst({
      where: {
        deletedAt: null,
        ...(app.userId ? { id: app.userId } : { email: app.campusEmail ?? app.email.toLowerCase() }),
      },
      select: { id: true },
    });
    if (account) {
      await linkMentor(tx, account.id, app, input);
      await tx.mentorApplication.update({ where: { id }, data: { userId: account.id } });
    }
    // Akun luar kampus dibuat saat pertama kali login; lihat resolveUser di routes/auth.ts.
    return {
      result: { id, status: "APPROVED" as const, tier: input.tier, weeklyQuota: input.weeklyQuota },
      mail: {
        email: app.email, fullName: app.fullName, fields: app.fields, userId: account?.id ?? null,
        tier: input.tier, reason: input.reason ?? null, viaCampus: app.userId !== null || app.campusEmail !== null,
      },
    };
  });
  // FR-92: dikirim setelah transaksi selesai supaya email tidak terkirim untuk persetujuan yang batal.
  await mailApplicationApproved(mail);
  return result;
}

type Tx = Prisma.TransactionClient;

export async function linkMentor(
  tx: Tx,
  userId: string,
  app: { fields: string[]; motivation: string; meetUrl: string },
  input: { tier: ApproveInput["tier"]; weeklyQuota: number; reason?: string | null },
) {
  await tx.userRole.upsert({
    where: { userId_role: { userId, role: "MENTOR" as Role } },
    update: {},
    create: { userId, role: "MENTOR" as Role },
  });
  await tx.mentor.upsert({
    where: { userId },
    update: { tier: input.tier, weeklyQuota: input.weeklyQuota, reason: input.reason ?? null },
    create: {
      userId,
      expertise: app.fields,
      bio: app.motivation,
      meetUrl: app.meetUrl,
      tier: input.tier,
      weeklyQuota: input.weeklyQuota,
      reason: input.reason ?? null,
    },
  });
}

export async function rejectApplication(id: string, reason: string) {
  const { count } = await prisma.mentorApplication.updateMany({
    where: { id, status: "PENDING" },
    data: { status: "REJECTED", reviewNote: reason, reviewedAt: new Date() },
  });
  if (count === 0) {
    const exists = await prisma.mentorApplication.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw notFound("Pengajuan tidak ditemukan");
    throw conflict("Pengajuan ini sudah diproses");
  }
  const app = await prisma.mentorApplication.findUniqueOrThrow({
    where: { id },
    select: { email: true, fullName: true, fields: true, userId: true },
  });
  await mailApplicationRejected({ ...app, reason });
  return { id, status: "REJECTED" as const };
}

// FR-70: admin mengubah tier dan kuota; hanya berlaku untuk pembelian baru. Admin juga bisa
// menonaktifkan mentor: listedWhere di services/mentoring.ts menyaring mentor yang tidak aktif.
export async function updateMentor(
  id: string,
  patch: { tier?: ApproveInput["tier"]; weeklyQuota?: number; reason?: string; active?: boolean; note?: string },
  actorId?: string,
) {
  const mentor = await prisma.mentor.findUnique({ where: { id }, select: { id: true } });
  if (!mentor) throw notFound("Mentor tidak ditemukan");
  const { note, ...data } = patch;
  if (data.active !== undefined) {
    console.info(`[admin] ${actorId ?? "?"} ${data.active ? "mengaktifkan" : "menonaktifkan"} mentor ${id}${note ? `: ${note}` : ""}`);
  }
  return prisma.mentor.update({
    where: { id },
    data,
    select: { id: true, userId: true, tier: true, weeklyQuota: true, reason: true, active: true },
  });
}

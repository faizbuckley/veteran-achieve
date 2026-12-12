// Form pengajuan lomba dari publik (FR-78). Isian lomba mengikuti aturan FR-45; setiap cabang mengikuti FR-79.
import { z } from "zod";
import { pageQuery } from "./pagination.js";

// Email disimpan dan dibandingkan dalam huruf kecil tanpa spasi.
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

const workEmail = z
  .string({ error: "Wajib diisi" })
  .transform(normalizeEmail)
  .pipe(z.email({ error: "Email tidak valid" }).max(200));

// Nomor Indonesia; spasi dan tanda hubung dibuang dulu.
const phone = z
  .string({ error: "Wajib diisi" })
  .transform((value) => value.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^(\+62|0)8[0-9]{7,11}$/, "Nomor WhatsApp tidak valid"));

// Isian kosong dikirim sebagai "" atau null; dianggap tidak diisi.
const blank = (value: unknown) => (typeof value === "string" && value.trim() === "" ? null : value);

const optionalText = (max: number) => z.preprocess(blank, z.string().trim().max(max).nullish());
const optionalUrl = z.preprocess(blank, z.url({ protocol: /^https?$/, error: "URL tidak valid" }).max(500).nullish());
const isoDate = z.union([z.iso.date(), z.iso.datetime({ offset: true, local: true })], {
  error: "Tanggal tidak valid",
});

const timelineRow = z.strictObject({
  label: z.string().trim().min(2, "Minimal 2 karakter").max(80),
  date: isoDate,
});

const MEMBER_MIN = 1;
const MEMBER_MAX = 10;

export const trackInput = z
  .strictObject({
    name: z.string().trim().min(1, "Nama cabang wajib diisi").max(80),
    category: optionalText(60),
    description: z.string().trim().max(500).default(""),
    requirements: z.string().trim().min(1, "Wajib diisi").max(2000),
    minMembers: z.number({ error: "Wajib diisi" }).int().min(MEMBER_MIN).max(MEMBER_MAX),
    maxMembers: z.number({ error: "Wajib diisi" }).int().min(MEMBER_MIN).max(MEMBER_MAX),
    slotTim: z.number().int().min(2).max(MEMBER_MAX).nullish(),
    fee: z.number().int().min(0, "Tidak boleh negatif").max(2_000_000_000).default(0),
    prizePool: z.number().int().min(0).max(2_000_000_000).nullish(),
    mode: z.enum(["ONLINE", "OFFLINE", "HYBRID"], { error: "Pilih format lomba" }),
    region: z.enum(["JABODETABEK", "JAWA", "LUAR_JAWA"]).nullish(),
    deadline: isoDate,
    registerUrl: z.url({ protocol: /^https?$/, error: "URL tidak valid" }).max(500),
    guidebookUrl: optionalUrl,
  })
  .superRefine((track, ctx) => {
    if (track.minMembers > track.maxMembers) {
      ctx.addIssue({
        code: "custom",
        path: ["minMembers"],
        message: "Minimal anggota tidak boleh lebih besar dari maksimal",
      });
    }
    // Samakan dengan aturan lomba tim (kegiatan.ts): cabang dengan maksimal > 1 harus minimal 2.
    if (track.maxMembers > 1 && track.minMembers < 2) {
      ctx.addIssue({
        code: "custom",
        path: ["minMembers"],
        message: "Lomba tim minimal 2 anggota. Untuk lomba individu, isi minimal dan maksimal 1.",
      });
    }
    if (track.mode !== "ONLINE" && !track.region) {
      ctx.addIssue({ code: "custom", path: ["region"], message: "Wajib diisi untuk lomba offline atau hybrid" });
    }
  });

export const submissionInput = z.strictObject({
  // Identitas pengaju (langkah 1).
  firstName: z.string().trim().min(1, "Wajib diisi").max(50),
  lastName: z.string().trim().min(1, "Wajib diisi").max(50),
  company: z.string().trim().min(2, "Minimal 2 karakter").max(120),
  organization: optionalText(120),
  workEmail,
  phone,
  // Data lomba (langkah 2).
  title: z.string().trim().min(3, "Minimal 3 karakter").max(150),
  organizer: z.string().trim().min(2, "Minimal 2 karakter").max(120),
  tingkat: z.enum(["KAMPUS", "REGIONAL", "NASIONAL", "INTERNASIONAL"], { error: "Pilih tingkat" }),
  description: z.string().trim().min(10, "Minimal 10 karakter").max(5000),
  // Jadwal umum lomba (FR-78): buka pendaftaran dan pengumuman. Deadline ada per cabang.
  registrationOpenAt: isoDate,
  announcementAt: isoDate,
  timeline: z.array(timelineRow).max(10, "Maksimal 10 baris").default([]),
  instagramUrl: optionalUrl,
  tracks: z
    .array(trackInput, { error: "Isi minimal satu cabang" })
    .min(1, "Isi minimal satu cabang")
    .max(10, "Maksimal 10 cabang")
    .superRefine((tracks, ctx) => {
      const seen = new Set<string>();
      tracks.forEach((track, index) => {
        const key = track.name.toLowerCase();
        if (seen.has(key)) {
          ctx.addIssue({ code: "custom", path: [index, "name"], message: "Nama cabang sudah dipakai" });
        }
        seen.add(key);
      });
    }),
}).superRefine((value, ctx) => {
  if (!value.tracks?.length) return;
  const deadlines = value.tracks.map((t) => new Date(t.deadline).getTime());
  if (!(new Date(value.registrationOpenAt).getTime() < Math.min(...deadlines))) {
    ctx.addIssue({ code: "custom", path: ["registrationOpenAt"], message: "Harus sebelum tanggal tutup pendaftaran" });
  }
  if (!(new Date(value.announcementAt).getTime() > Math.max(...deadlines))) {
    ctx.addIssue({ code: "custom", path: ["announcementAt"], message: "Harus sesudah tanggal tutup pendaftaran" });
  }
});

export type SubmissionInput = z.infer<typeof submissionInput>;
export type TrackInput = z.infer<typeof trackInput>;

// Admin (FR-36): daftar hanya pengajuan yang sudah dikonfirmasi email.
export const submissionListQuery = pageQuery.extend({
  status: z.enum(["MENUNGGU", "DISETUJUI", "DITOLAK"]).optional(),
  q: z.string().trim().max(100).optional(),
});
export type SubmissionListQuery = z.infer<typeof submissionListQuery>;

// Kategori lomba wajib dipilih admin saat menyetujui; form publik tidak punya kategori tingkat lomba.
export const approveInput = z.strictObject({
  categoryId: z.number({ error: "Pilih kategori" }).int().positive("Pilih kategori"),
});

export const rejectInput = z.strictObject({
  reason: z.string().trim().min(3, "Isi alasan singkat").max(200),
});

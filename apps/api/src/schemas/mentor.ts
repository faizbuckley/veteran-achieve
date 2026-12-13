// Formulir pendaftaran mentor (FR-23, FR-50) dan keputusan admin (FR-36, FR-70).
// Aturan mengikuti apply-mentor/validation.ts di FE; server memvalidasi ulang (NFR-17).
import { z } from "zod";
import { pageQuery } from "./pagination.js";

export const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;
export const TIME_SLOTS = {
  pagi: "08.00–11.00",
  siang: "13.00–16.00",
  sore: "16.00–18.00",
  malam: "19.00–21.00",
} as const;
export const TIERS = ["BUDDY", "ACE", "VETERAN"] as const;

// Bentuk kiriman multipart: satu nilai muncul sebagai teks, banyak nilai sebagai daftar.
const list = <T extends 
z.ZodType>(item: T) =>
  z.preprocess((value) => (value === undefined || value === "" ? [] : Array.isArray(value) ? value : [value]), z.array(item));

const text = (max: number) => z.string().trim().max(max);

const isPhone = (value: string) => {
  const digits = value.replace(/[\s().-]/g, "");
  // Nomor Indonesia (08…, 628…, +628…) atau nomor internasional berawalan +.
  return /^(\+62|62|0)8\d{7,11}$/.test(digits) || /^\+(?!62)\d{8,15}$/.test(digits);
};

const isMeetLink = (value: string) => {
  try {
    const url = new URL(value);
    const host = url.hostname;
    const meet = host === "meet.google.com" && url.pathname.length > 1;
    const zoom = (host === "zoom.us" || host.endsWith(".zoom.us")) && url.pathname.length > 1;
    return url.protocol === "https:" && (meet || zoom);
  } catch {
    return false;
  }
};

const isOptionalUrl = (value: string) => {
  if (value === "") return true;
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

const isObjectPayload = (payload: { value: unknown }) =>
  typeof payload.value === "object" && payload.value !== null;
const needsSlots = (value: { availability?: unknown }) =>
  typeof value.availability !== "string" || value.availability.trim() === "";

export const mentorApplicationInput = z
  .object({
    status: z.enum(["upnvj", "other", "working"], { error: "Pilih status" }),
    nim: text(20).default(""),
    campusEmail: text(120).default(""),
    campusName: text(120).default(""),
    semester: text(3).default(""),
    company: text(120).default(""),
    jobRole: text(120).default(""),
    fullName: text(100).min(2, "Isi nama lengkapmu"),
    email: z.email({ error: "Format belum benar. Contoh: nama@gmail.com" }).max(120),
    whatsapp: text(20).refine(isPhone, "Format belum benar. Contoh: 081234567890"),
    gender: text(40).default(""),
    fields: list(text(40).min(2))
      .pipe(z.array(z.string()).min(1, "Pilih minimal satu bidang").max(7, "Pilih maksimal 7 bidang")),
    motivation: text(1000).min(50, "Tulis minimal 50 karakter"),
    achievements: text(1000).min(10, "Tulis nama lomba, tahun, dan hasilnya"),
    proofLink: text(300)
      .default("")
      .refine(isOptionalUrl, "Tautan belum benar. Contoh: https://linkedin.com/in/nama"),
    // Jadwal: teks bebas dari form (mis. "Sen–Rab 19.00–21.00 WIB"), atau hari + rentang waktu.
    availability: text(120)
      .default("")
      .refine((value) => value === "" || value.length >= 5, "Tulis hari dan jam yang biasanya tersedia"),
    days: list(z.enum(DAYS, { error: "Pilih hari" })),
    timeSlot: z
      .enum(Object.keys(TIME_SLOTS) as [keyof typeof TIME_SLOTS, ...(keyof typeof TIME_SLOTS)[]], {
        error: "Pilih rentang waktu",
      })
      .optional(),
    meetUrl: text(300).refine(isMeetLink, "Isi tautan Google Meet atau Zoom"),
    consent: z.string().refine((value) => value === "true", "Centang persetujuan untuk mengirim pengajuan"),
  })
  .superRefine((value, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (value.status === "upnvj") {
      if (!/^\d{8,15}$/.test(value.nim)) issue("nim", "Isi NIM dengan angka saja.");
      if (!/^[^\s@]+@mahasiswa\.upnvj\.ac\.id$/i.test(value.campusEmail)) {
        issue("campusEmail", "Gunakan email @mahasiswa.upnvj.ac.id.");
      }
    } else if (value.status === "other") {
      if (value.campusName.length < 3) issue("campusName", "Tulis nama lengkap kampus.");
      if (!/^([1-9]|1[0-4])$/.test(value.semester)) issue("semester", "Isi semester dengan angka 1–14.");
    } else {
      if (value.company.length < 2) issue("company", "Isi nama perusahaan atau instansi.");
      if (value.jobRole.length < 2) issue("jobRole", "Isi peran atau jabatanmu.");
    }
  })
  // Hari dan rentang waktu wajib kalau jadwal tidak ditulis bebas. Dicek walau isian lain
  // salah, supaya semua kesalahan tampil sekaligus.
  .refine((value) => !needsSlots(value) || (Array.isArray(value.days) && value.days.length > 0), {
    path: ["days"],
    message: "Pilih minimal satu hari",
    when: isObjectPayload,
  })
  .refine((value) => !needsSlots(value) || value.timeSlot !== undefined, {
    path: ["timeSlot"],
    message: "Pilih rentang waktu",
    when: isObjectPayload,
  });
export type MentorApplicationInput = z.infer<typeof mentorApplicationInput>;

export const approveInput = z.object({
  tier: z.enum(TIERS, { error: "Pilih tier: Buddy, Ace, atau Veteran" }),
  weeklyQuota: z.coerce.number().int("Harus bilangan bulat").min(0).max(50, "Maksimal 50 sesi per minggu").optional().default(0),
  reason: z.string().trim().max(300).optional(),
});
export type ApproveInput = z.infer<typeof approveInput>;

export const rejectInput = z.object({
  reason: text(200).min(3, "Isi alasan singkat"),
});

export const mentorPatchInput = z
  .object({
    tier: z.enum(TIERS).optional(),
    weeklyQuota: z.coerce.number().int().min(0).max(50).optional(),
    reason: z.string().trim().max(300).optional(),
    // Nonaktif: hilang dari direktori dan tidak bisa dibeli; sesi terkonfirmasi tetap berjalan.
    active: z.boolean().optional(),
    // Catatan internal saat menonaktifkan; dicatat di log server, tidak tampil publik.
    note: z.string().trim().max(200).optional(),
  })
  .refine(
    (v) => v.tier !== undefined || v.weeklyQuota !== undefined || v.reason !== undefined || v.active !== undefined,
    "Tidak ada yang diubah",
  )
  .refine((v) => v.active !== false || (v.note?.length ?? 0) >= 3, {
    path: ["note"],
    message: "Isi catatan minimal 3 karakter",
  });

export const applicationListQuery = pageQuery.extend({
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
  q: z.string().trim().max(100).optional(),
});

// Profil yang boleh diubah mentor sendiri. Isian kosong disimpan null (menghapus isi).
const profileText = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z.string().trim().max(100, "Maksimal 100 karakter").nullable(),
);
export const mentorProfileInput = z
  .strictObject({
    company: profileText.optional(),
    jobRole: profileText.optional(),
  })
  .refine((v) => v.company !== undefined || v.jobRole !== undefined, "Tidak ada yang diubah");

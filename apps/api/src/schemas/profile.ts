import { z } from "zod";
import { pageQuery } from "./pagination.js";

// Dipakai skills, specialties, dan interests.
const tagList = z
  .array(z.string().trim().min(1, "Isian tidak boleh kosong").max(40))
  .max(20, "Maksimal 20 isian")
  // Kembar tanpa melihat huruf besar kecil dibuang; urutan pertama dipertahankan.
  .transform((list) => [...new Map(list.map((s) => [s.toLowerCase(), s] as const).reverse()).values()].reverse());

// Hanya http/https: link ini ditampilkan ke pengguna lain.
const webUrl = z.url({ protocol: /^https?$/, error: "URL harus diawali http:// atau https://" }).max(500);

// Proyek dan sertifikat: judul dengan tautan opsional (FR-3).
const entries = z
  .array(
    z.strictObject({
      title: z.string().trim().min(2, "Minimal 2 karakter").max(100),
      // Isian kosong ("" atau tidak dikirim) disimpan null.
      url: z.preprocess((value) => (value === "" || value === undefined ? null : value), webUrl.nullable()),
    }),
  )
  .max(10, "Maksimal 10 item");

export const ANGKATAN_MIN = 2023;
export const ANGKATAN_MAX = 2026;

export const profileInput = z.strictObject({
  facultyId: z.number().int().positive().nullable().optional(),
  studyProgramId: z.number().int().positive().nullable().optional(),
  angkatan: z
    .number()
    .int()
    .min(ANGKATAN_MIN, `Angkatan ${ANGKATAN_MIN} sampai ${ANGKATAN_MAX}`)
    .max(ANGKATAN_MAX, `Angkatan ${ANGKATAN_MIN} sampai ${ANGKATAN_MAX}`)
    .nullable()
    .optional(),
  mainRole: z.string().trim().min(2, "Minimal 2 karakter").max(50).optional(),
  skills: tagList.optional(),
  specialties: tagList.optional(),
  interests: tagList.optional(),
  projects: entries.optional(),
  certificates: entries.optional(),
  portfolio: webUrl.nullable().optional(),
  history: z.string().trim().max(2000).nullable().optional(),
});

export type ProfileInput = z.infer<typeof profileInput>;

const masterId = z.coerce.number().int().positive().optional();

export const userSearchQuery = pageQuery.extend({
  q: z.string().trim().max(100).optional(),
  facultyId: masterId,
  studyProgramId: masterId,
});
export type UserSearchQuery = z.infer<typeof userSearchQuery>;

import { z } from "zod";
import { pageQuery } from "./pagination.js";

const role = z.string().trim().min(2, "Minimal 2 karakter").max(50);
const id = z.coerce.number().int().positive();

export const createLobbyInput = z.strictObject({
  kegiatanId: z.string().min(1),
  teamName: z.string().trim().min(3, "Minimal 3 karakter").max(50),
  slots: z.number().int().min(2, "Minimal 2 slot").max(20),
  rolesNeeded: z.array(role).max(19),
  description: z.string().trim().max(500, "Maksimal 500 karakter").default(""),
  // Cabang lomba (FR-79). Wajib bila lomba punya lebih dari satu cabang.
  trackId: z.string().min(1).optional(),
});
export type CreateLobbyInput = z.infer<typeof createLobbyInput>;

// Edit lobby oleh host (FR-93). Nama dan deskripsi bisa diubah selama lobby belum bubar;
// kapasitas dan role slot kosong hanya selama belum Terkunci (dicek di service).
// openRoles = role untuk slot yang masih kosong, jumlahnya harus slots dikurangi anggota.
export const lobbyUpdateInput = z
  .strictObject({
    teamName: z.string().trim().min(3, "Minimal 3 karakter").max(50).optional(),
    description: z.string().trim().max(500, "Maksimal 500 karakter").optional(),
    slots: z.number().int().min(2, "Minimal 2 slot").max(20).optional(),
    openRoles: z.array(role).max(19).optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), "Tidak ada yang diubah");
export type LobbyUpdateInput = z.infer<typeof lobbyUpdateInput>;

// Alasan kick (FR-94): kategori + keterangan wajib. Membatalkan undangan tidak butuh alasan.
export const KICK_REASONS = ["TIDAK_AKTIF", "TIDAK_COCOK", "TIDAK_KOMITMEN", "LAINNYA"] as const;
export const KICK_LABEL: Record<(typeof KICK_REASONS)[number], string> = {
  TIDAK_AKTIF: "Tidak aktif atau tidak merespons",
  TIDAK_COCOK: "Bidang atau skill tidak cocok",
  TIDAK_KOMITMEN: "Tidak memenuhi kesepakatan tim",
  LAINNYA: "Lainnya",
};
export const kickInput = z.strictObject({
  reason: z.enum(KICK_REASONS, { message: "Pilih alasan" }).optional(),
  note: z.string().trim().min(10, "Tulis keterangan minimal 10 karakter").max(300, "Maksimal 300 karakter").optional(),
});
export type KickInput = z.infer<typeof kickInput>;

export const joinInput = z.strictObject({ role });

// Kontak pribadi tidak boleh di catatan (FR-14): nomor HP, kata WhatsApp/Instagram/LINE, atau @akun.
function hasContact(text: string) {
  const compact = text.replace(/[\s.\-()]/g, "");
  return (
    /(\+?62|0)8\d{7,11}/.test(compact) ||
    /\b(wa|whatsapp|ig|instagram|line|telegram)\b/i.test(text) ||
    /@[\w.]{3,}/.test(text)
  );
}

// Catatan perkenalan wajib saat minta gabung (FR-14).
export const joinRequestInput = z.strictObject({
  role,
  note: z
    .string()
    .trim()
    .min(20, "Minimal 20 karakter")
    .max(300, "Maksimal 300 karakter")
    .refine((text) => !hasContact(text), "Jangan cantumkan kontak pribadi (nomor WhatsApp, Instagram, LINE)"),
});

// Alasan tolak wajib (FR-15).
export const rejectInput = z.strictObject({
  reason: z.string().trim().min(3, "Isi alasan singkat").max(200),
});
export const inviteInput = z.strictObject({ userId: z.string().min(1), role });
export const readyInput = z.strictObject({ ready: z.boolean().default(true) });

export const browseQuery = pageQuery.extend({
  // Cari nama tim atau judul lomba, tidak peka huruf besar-kecil.
  q: z.string().trim().max(100).optional(),
  kegiatanId: z.string().optional(),
  trackId: z.string().min(1).optional(),
  role: z.string().trim().max(50).optional(),
  facultyId: id.optional(),
  studyProgramId: id.optional(),
});
export type BrowseQuery = z.infer<typeof browseQuery>;

// Tab Participants (FR-54): filter status, skill, dan fakultas.
export const participantsQuery = pageQuery.extend({
  status: z.enum(["LOOKING", "SOLO", "HAS_TEAM"]).optional(),
  skill: z.string().trim().max(40).optional(),
  facultyId: id.optional(),
});
export type ParticipantsQuery = z.infer<typeof participantsQuery>;

// Tanda ikut lomba oleh pengguna sendiri (FR-59). HAS_TEAM tidak bisa dipilih manual.
export const participationInput = z.strictObject({ status: z.enum(["LOOKING", "SOLO"]) });

// Chat lobby (FR-22).
export const messageInput = z.strictObject({
  body: z.string().trim().min(1, "Pesan tidak boleh kosong").max(500, "Maksimal 500 karakter"),
});
export const messagesQuery = z.object({
  after: z.coerce.date().optional(),
});

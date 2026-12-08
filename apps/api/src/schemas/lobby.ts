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

// Deskripsi tim hanya bisa diubah host, dan hanya selama tim belum terkunci (service).
export const lobbyUpdateInput = z.strictObject({
  description: z.string().trim().max(500, "Maksimal 500 karakter"),
});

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

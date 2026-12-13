import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  WEB_ORIGIN: z.string().url(),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16, "JWT_SECRET minimal 16 karakter"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  ALLOWED_EMAIL_DOMAIN: z.string().default("mahasiswa.upnvj.ac.id"),
  // Dibuat opsional dulu sampai modul auth dan pembayaran dikerjakan; ketatkan setelahnya.
  GOOGLE_CLIENT_ID: z.string().default(""),
  GOOGLE_CLIENT_SECRET: z.string().default(""),
  GOOGLE_CALLBACK_URL: z
    .string()
    .default("http://localhost:4000/api/auth/google/callback"),
  // Link Meet otomatis lewat Google Calendar mentor (FR-26). Redirect URI ini wajib didaftarkan di OAuth Client.
  // Kosong = diturunkan dari GOOGLE_CALLBACK_URL (…/google/callback menjadi …/google/calendar/callback).
  GOOGLE_CALENDAR_CALLBACK_URL: z.string().default(""),
  // Kunci enkripsi refresh token Calendar. Kosong = diturunkan dari JWT_SECRET.
  CALENDAR_TOKEN_KEY: z.string().default(""),
  // "true" = tidak memanggil Google; link Meet palsu untuk tes dan demo lokal. Jangan dipakai di produksi.
  CALENDAR_FAKE: z
    .string()
    .default("")
    .transform((v) => v === "true"),
  ADMIN_EMAILS: z
    .string()
    .default("")
    .transform((v) =>
      v
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    ),
  MIDTRANS_SERVER_KEY: z.string().default(""),
  // Secret penanda tangan webhook pembayaran simulasi (FR-31, NFR-2). Kosong = webhook menolak semua.
  PAYMENT_WEBHOOK_SECRET: z.string().default(""),
  // Captcha form pengajuan lomba (FR-78). Kosong = semua pengajuan ditolak. Tes memakai Turnstile test key.
  TURNSTILE_SECRET_KEY: z.string().default(""),
  // Daftar hostname yang boleh lolos captcha, dipisah koma. Kosong = semua verifikasi ditolak.
  TURNSTILE_HOSTNAMES: z.string().default(""),
  // Email transaksional (konfirmasi, persetujuan, penolakan) lewat Brevo. Kosong = pesan hanya dicatat di log.
  BREVO_API_KEY: z.string().default(""),
  // Pengirim, format "Nama <alamat@email>". Alamat wajib sudah diverifikasi di Brevo.
  MAIL_FROM: z.string().default(""),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Konfigurasi .env tidak valid:");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;

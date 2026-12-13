// Kabar hasil pengajuan mentor (FR-92): email ke email pribadi di form (FR-50) + notifikasi lonceng
// bila pengaju sudah punya akun. Kegagalan kirim email tidak membatalkan keputusan admin;
// statusnya tetap terlihat di Account Settings > Jadi mentor (FR-91).
import type { MentorTier } from "@prisma/client";
import { env } from "../lib/env.js";
import { sendMail } from "../lib/mail.js";
import { prisma } from "../lib/prisma.js";
import { TIER_PRICE } from "./mentoring.js";
import { notify } from "./notify.js";

const TIER_NAME: Record<MentorTier, string> = { BUDDY: "Buddy", ACE: "Ace", VETERAN: "Veteran" };
const rupiah = (n: number) => `Rp${n.toLocaleString("id-ID")}`;
const SIGN_OFF = ["", "Salam,", "Tim Veteran Achieve", "", "Ada pertanyaan? Balas email ini atau buka tombol Bantuan di aplikasi."];

type Applicant = { email: string; fullName: string; fields: string[]; userId: string | null };

async function deliver(to: string, subject: string, lines: string[]) {
  try {
    await sendMail({ to, subject, text: [...lines, ...SIGN_OFF].join("\n") });
  } catch (err) {
    console.error(`Email "${subject}" gagal dikirim`, err);
  }
}

async function inApp(userId: string | null, type: string, title: string, body: string) {
  if (!userId) return;
  try {
    await notify(prisma, [userId], type, title, body);
  } catch (err) {
    console.error("Notifikasi pengajuan mentor gagal dibuat", err);
  }
}

// 1) Pengajuan masuk dan menunggu tinjauan admin.
export async function mailApplicationReceived(app: Applicant) {
  await deliver(app.email, "Pengajuan mentor kamu sudah kami terima", [
    `Halo ${app.fullName},`,
    "",
    `Terima kasih sudah mendaftar jadi mentor Veteran Achieve untuk bidang ${app.fields.join(", ")}.`,
    "Pengajuanmu sekarang berstatus Menunggu dan sedang ditinjau admin.",
    "Kami kabari lewat email ini begitu ada keputusan.",
  ]);
  await inApp(app.userId, "MENTOR_APPLICATION_RECEIVED", "Pengajuan mentor terkirim", "Admin sedang meninjau pengajuanmu. Hasilnya dikirim lewat notifikasi dan email.");
}

// 2) Disetujui: tier, harga, cara masuk, dan langkah melengkapi profil mentor (FR-84).
export async function mailApplicationApproved(app: Applicant & { tier: MentorTier; reason: string | null; viaCampus: boolean }) {
  const tier = TIER_NAME[app.tier];
  const login = app.viaCampus
    ? "Masuk seperti biasa pakai akun Google kampus kamu. Menu Dashboard Mentor sekarang muncul di akunmu."
    : `Masuk lewat tombol "Masuk dengan Google" pakai email ini (${app.email}). Email lain tidak akan dikenali sebagai mentor.`;
  await deliver(app.email, "Selamat, kamu resmi jadi mentor Veteran Achieve", [
    `Halo ${app.fullName},`,
    "",
    "Pengajuan mentor kamu sudah disetujui admin.",
    `Tier kamu: ${tier}, harga Sesi Mentoring ${rupiah(TIER_PRICE[app.tier])} untuk 2 sesi × 60 menit.`,
    ...(app.reason ? [`Catatan admin: ${app.reason}`] : []),
    "",
    "Langkah berikutnya:",
    `1. ${login}`,
    `2. Buka Dashboard Mentor (${env.WEB_ORIGIN}/mentor) dan lengkapi checklist "Lengkapi profil mentor": kapasitas mingguan, jadwal ketersediaan, topik sesi, lomba yang dikuasai, dan rekening atau e-wallet untuk honor.`,
    "3. Profilmu tampil di Cari Mentor setelah semua item wajib terisi.",
  ]);
  await inApp(app.userId, "MENTOR_APPLICATION_APPROVED", "Kamu resmi jadi mentor", `Tier ${tier}. Lengkapi profil mentor di Dashboard Mentor supaya tampil di Cari Mentor.`);
}

// 3) Ditolak: alasan dari admin wajib ikut, dan pengaju boleh mengajukan ulang.
export async function mailApplicationRejected(app: Applicant & { reason: string }) {
  await deliver(app.email, "Hasil pengajuan mentor Veteran Achieve", [
    `Halo ${app.fullName},`,
    "",
    "Terima kasih sudah mendaftar jadi mentor. Untuk saat ini pengajuanmu belum bisa kami setujui.",
    `Alasan dari admin: ${app.reason}`,
    "",
    `Kamu boleh mengajukan lagi setelah melengkapi hal di atas: ${env.WEB_ORIGIN}/apply-mentor`,
  ]);
  await inApp(app.userId, "MENTOR_APPLICATION_REJECTED", "Pengajuan mentor belum disetujui", `Alasan: ${app.reason}`);
}

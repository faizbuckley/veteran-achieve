// Email transaksional: pengajuan lomba (FR-78) dan hasil pengajuan mentor (FR-92). Memakai Brevo bila BREVO_API_KEY terisi.
// Tanpa kunci (dev dan tes), pesan hanya dicatat ke log; di tes juga disimpan agar bisa dibaca.
import { env } from "./env.js";

export type MailMessage = { to: string; subject: string; text: string };
export type MailRecord = MailMessage & { at: Date };

const outbox: MailRecord[] = [];

export function sentMail(): MailRecord[] {
  return [...outbox];
}

export function clearSentMail() {
  outbox.length = 0;
}

// MAIL_FROM berbentuk "Nama <alamat@email>" atau cukup "alamat@email".
// Alamat ini harus sudah diverifikasi sebagai pengirim di Brevo.
export function parseSender(value: string): { name: string; email: string } {
  const match = value.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (match) return { name: match[1] || "Veteran Achieve", email: match[2].trim() };
  return { name: "Veteran Achieve", email: value.trim() };
}

export async function sendMail(message: MailMessage): Promise<void> {
  if (process.env.NODE_ENV === "test") outbox.push({ ...message, at: new Date() });

  if (!env.BREVO_API_KEY) {
    console.log(`[mail] belum dikonfigurasi, pesan untuk ${message.to}: ${message.subject}\n${message.text}`);
    return;
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": env.BREVO_API_KEY,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: parseSender(env.MAIL_FROM),
      to: [{ email: message.to }],
      subject: message.subject,
      textContent: message.text,
    }),
  });
  if (!res.ok) throw new Error(`Brevo menolak pengiriman email: ${res.status}`);
}

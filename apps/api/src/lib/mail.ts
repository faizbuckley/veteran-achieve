// Email transaksional untuk pengajuan lomba (FR-78). Memakai Resend bila RESEND_API_KEY terisi.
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

export async function sendMail(message: MailMessage): Promise<void> {
  if (process.env.NODE_ENV === "test") outbox.push({ ...message, at: new Date() });

  if (!env.RESEND_API_KEY) {
    console.log(`[mail] belum dikonfigurasi, pesan untuk ${message.to}: ${message.subject}\n${message.text}`);
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [message.to],
      subject: message.subject,
      text: message.text,
    }),
  });
  if (!res.ok) throw new Error(`Resend menolak pengiriman email: ${res.status}`);
}

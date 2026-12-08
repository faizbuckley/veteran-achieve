// Verifikasi captcha Cloudflare Turnstile untuk form pengajuan lomba (FR-78).
// Tanpa TURNSTILE_SECRET_KEY, verifikasi gagal (tertutup). Tes mengganti verifier lewat setCaptchaVerifier.
import { env } from "./env.js";

export type CaptchaVerifier = (token: string, ip: string | undefined) => Promise<boolean>;

let override: CaptchaVerifier | null = null;

export function setCaptchaVerifier(fn: CaptchaVerifier | null) {
  override = fn;
}

export async function verifyCaptcha(token: string, ip: string | undefined): Promise<boolean> {
  if (override) return override(token, ip);
  if (!token || !env.TURNSTILE_SECRET_KEY) return false;

  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
  if (ip) body.set("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
  });
  if (!res.ok) return false;
  const data = (await res.json()) as { success?: boolean };
  return data.success === true;
}

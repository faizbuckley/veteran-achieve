// Verifikasi captcha Cloudflare Turnstile untuk form pengajuan lomba (FR-78).
// Tanpa TURNSTILE_SECRET_KEY, verifikasi gagal (tertutup). Tes mengganti verifier lewat setCaptchaVerifier.
import { env } from "./env.js";

export type CaptchaVerifier = (token: string, ip: string | undefined) => Promise<boolean>;

let override: CaptchaVerifier | null = null;

export function setCaptchaVerifier(fn: CaptchaVerifier | null) {
  override = fn;
}

const MAX_TOKEN_LENGTH = 2048;
const SITEVERIFY_TIMEOUT_MS = 10_000;

function allowedHostnames(): string[] {
  return env.TURNSTILE_HOSTNAMES.split(",")
    .map((host) => host.trim().toLowerCase())
    .filter((host) => host !== "");
}

export async function verifyCaptcha(token: string, ip: string | undefined): Promise<boolean> {
  if (override) return override(token, ip);
  if (typeof token !== "string" || token === "" || token.length > MAX_TOKEN_LENGTH) return false;
  if (!env.TURNSTILE_SECRET_KEY) return false;
  const hostnames = allowedHostnames();
  // Tanpa allowlist, token dari situs lain tidak boleh diterima.
  if (hostnames.length === 0) return false;

  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(SITEVERIFY_TIMEOUT_MS),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean; hostname?: unknown };
    return (
      data.success === true &&
      typeof data.hostname === "string" &&
      hostnames.includes(data.hostname.toLowerCase())
    );
  } catch {
    // Gagal jaringan atau timeout ditolak (tertutup), supaya kiriman tidak lolos tanpa verifikasi.
    return false;
  }
}

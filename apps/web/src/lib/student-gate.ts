// Cek sisi server untuk proxy.ts dan layout panel mahasiswa. Cookie sesi hanya berisi id pengguna,
// jadi perannya ditanyakan ke API.
import { isExternalMentor } from "./roles";

const API = (process.env.API_PROXY_TARGET ?? "http://localhost:4000").replace(/\/+$/, "");

export const SESSION_COOKIE = "va_token";

/**
 * `true` hanya bila sesi terbukti milik mentor eksternal. Tanpa sesi atau saat API tidak menjawab
 * hasilnya `false`: login tetap dijaga ProtectedRoute, dan data tetap dijaga 403 dari API.
 */
export async function isExternalMentorSession(token: string | undefined) {
  if (!token) return false;
  try {
    const res = await fetch(`${API}/api/me`, {
      headers: { cookie: `${SESSION_COOKIE}=${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return false;
    const json = await res.json();
    return isExternalMentor(json?.data);
  } catch {
    return false;
  }
}

// Integrasi Google Calendar dan link meeting untuk sesi yang sudah terkonfirmasi (Figma: Sesi per pembeli, FR-26, FR-84).
import { ApiError } from "@/lib/lobbies";

export interface CalendarConnection {
  connected: boolean;
  /** Akun Google yang tersambung. */
  email: string | null;
}

async function call<T>(path: string, init?: { method: "POST" | "PUT" | "DELETE"; body?: unknown }): Promise<T | null> {
  const response = await fetch(`/api${path}`, {
    method: init?.method ?? "GET",
    credentials: "include",
    cache: "no-store",
    ...(init?.body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(init.body) }),
  });
  if (response.status === 204) return null;
  const json = await response.json().catch(() => null);
  if (!response.ok || !json) {
    const error = json?.error;
    const detail = error?.fields ? Object.values(error.fields).join(" ") : "";
    throw new ApiError(detail || error?.message || `Gagal menghubungi server (${response.status})`, response.status, error?.code);
  }
  return json as T;
}

/** Status koneksi Google Calendar mentor (GET /mentors/me/calendar). */
export async function getCalendarConnection(): Promise<CalendarConnection> {
  try {
    const res = await call<{ data: CalendarConnection }>("/mentors/me/calendar");
    return { connected: !!res?.data.connected, email: res?.data.email ?? null };
  } catch {
    return { connected: false, email: null };
  }
}

/**
 * Mulai izin Google Calendar. Browser pindah ke halaman izin Google, lalu kembali ke halaman ini
 * dengan ?calendar=<hasil> (dibaca oleh calendarResultMessage).
 */
export const connectCalendar = async (): Promise<CalendarConnection> => {
  const back = `${window.location.pathname}#judul-per-pembeli`;
  // Rute API (bukan halaman Next), jadi perlu navigasi penuh.
  window.location.href = `/api/auth/google/calendar?returnTo=${encodeURIComponent(back)}`;
  return new Promise(() => {});
};

/** Putuskan Google Calendar (DELETE /mentors/me/calendar). Link yang sudah dibuat tetap berlaku. */
export const disconnectCalendar = async (): Promise<void> => {
  await call("/mentors/me/calendar", { method: "DELETE" });
};

/** Buat event + link Google Meet untuk satu sesi (POST /mentor-sessions/:id/generate-meet). Mengembalikan link. */
export const generateMeetLink = async (sessionId: string): Promise<string> => {
  const res = await call<{ data: { meetUrl: string } }>(`/mentor-sessions/${encodeURIComponent(sessionId)}/generate-meet`, { method: "POST" });
  if (!res?.data.meetUrl) throw new Error("Link Meet belum berhasil dibuat. Coba lagi atau isi manual.");
  return res.data.meetUrl;
};

/** Simpan link meeting manual untuk sesi terkonfirmasi dan kabari pembeli (PUT /mentor-sessions/:id/meet-url). */
export const saveMeetLink = async (sessionId: string, meetUrl: string): Promise<void> => {
  await call(`/mentor-sessions/${encodeURIComponent(sessionId)}/meet-url`, { method: "PUT", body: { meetUrl } });
};

// TODO: Connect to backend API when available
// Jadwalkan ulang sesi karena mentor berhalangan, mis. POST /mentor-sessions/:id/reschedule.
export const rescheduleSession = async (sessionId: string): Promise<void> => {
  void sessionId;
  throw new Error("Jadwal ulang sesi belum tersedia. Batalkan sesi dengan alasan, lalu buka slot baru.");
};

const RESULT_MESSAGE: Record<string, string> = {
  connected: "Google Calendar tersambung. Sekarang kamu bisa generate link Meet.",
  denied: "Izin Google Calendar dibatalkan. Kamu tetap bisa isi link manual.",
  scope_missing: "Izin kalender belum dicentang. Sambungkan lagi dan centang akses Google Calendar.",
  no_refresh_token: "Google belum memberi izin penuh. Putuskan akses aplikasi di akun Google, lalu sambungkan lagi.",
  state_mismatch: "Sesi penyambungan kedaluwarsa. Coba sambungkan lagi.",
};

/** Baca ?calendar=<hasil> setelah kembali dari Google, lalu hapus dari URL. */
export function calendarResultMessage(): string | null {
  if (typeof window === "undefined") return null;
  const url = new URL(window.location.href);
  const result = url.searchParams.get("calendar");
  if (!result) return null;
  url.searchParams.delete("calendar");
  window.history.replaceState(null, "", url.toString());
  return RESULT_MESSAGE[result] ?? "Google Calendar belum berhasil tersambung. Coba lagi atau isi link manual.";
}

// Data halaman mentor di luar dashboard: permintaan, riwayat, honor, lomba yang dibimbing, dan profil.
import { ApiError } from "@/lib/lobbies";
import type { MentorTier } from "@/lib/mentors";

export type SessionStage = "IDE" | "REVIEW";

interface Buyer {
  /** Nama tim di lobby; paket tanpa lobby memakai nama pembeli. */
  teamName: string;
  competitionTitle: string | null;
  buyerName: string;
  buyerFaculty: string | null;
  buyerNote: string | null;
  buyerNoteUpdatedAt: string | null;
}

export interface PortalRequest extends Buyer {
  id: string;
  stage: SessionStage;
  state: "MENUNGGU_MENTOR" | "USULAN_WAKTU" | "TERKONFIRMASI";
  respondBy: string | null;
  meetUrl: string | null;
  proposedStartsAt: string | null;
  slot: { startsAt: string; endsAt: string };
}

export interface HistoryItem extends Buyer {
  id: string;
  stage: SessionStage;
  state: "SELESAI" | "HANGUS";
  completedAt: string | null;
  rating: number | null;
  review: string | null;
  slot: { startsAt: string };
}

export interface HonorRow {
  /** Kosong untuk periode berjalan yang belum direkap. */
  id: string | null;
  periodStart: string;
  periodEnd: string;
  gross: number;
  platformFee: number;
  honorTotal: number;
  status: "BELUM_DIREKAP" | "BELUM_DIBAYAR" | "SUDAH_DIBAYAR";
  paidAt: string | null;
  sessionCount: number;
  running: boolean;
}

export interface PortalCompetition {
  id: string;
  title: string;
  category: string | null;
  deadline: string | null;
  selected: boolean;
  /** Jumlah tim yang paketnya masih aktif bersamamu di lomba ini. */
  teams: number;
  /** Ada sesi terkonfirmasi, jadi belum bisa dilepas. */
  locked: boolean;
}

export interface MentorProfile {
  name: string;
  tier: MentorTier;
  price: number;
  reason: string | null;
  bio: string;
  expertise: string[];
  meetUrl: string;
  bank: { name: string | null; accountNo: string | null; holder: string | null };
  bankComplete: boolean;
}

export interface ProfilePatch {
  name?: string;
  bio?: string;
  expertise?: string[];
  meetUrl?: string;
  bankName?: string;
  bankAccountNo?: string;
  bankAccountHolder?: string;
}

type Init = { method: "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown };

/** Pesan kesalahan per kolom dari server, dipakai form. */
export class FieldError extends ApiError {
  constructor(
    message: string,
    status: number,
    readonly fields: Record<string, string>,
    code?: string,
  ) {
    super(message, status, code);
  }
}

async function call<T>(path: string, init?: Init): Promise<T | null> {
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
    const fields: Record<string, string> = error?.fields ?? {};
    const detail = Object.values(fields).join(" ");
    throw new FieldError(detail || error?.message || `Gagal menghubungi server (${response.status})`, response.status, fields, error?.code);
  }
  return json as T;
}

const read = async <T>(path: string) => (await call<{ data: T }>(path))!.data;

export const getPortalRequests = () => read<PortalRequest[]>("/mentors/me/requests");
export const getHistory = () => read<HistoryItem[]>("/mentors/me/sessions");
export const getHonor = async () => (await read<{ rows: HonorRow[] }>("/mentors/me/honor")).rows;
export const getCompetitions = () => read<PortalCompetition[]>("/mentors/me/competitions");
export const getMentorProfile = () => read<MentorProfile>("/mentors/me/profile");

export const chooseCompetition = (id: string) =>
  call(`/mentors/me/competitions/${encodeURIComponent(id)}`, { method: "POST" });
export const releaseCompetition = (id: string) =>
  call(`/mentors/me/competitions/${encodeURIComponent(id)}`, { method: "DELETE" });
export const saveMentorProfile = (patch: ProfilePatch) => call("/mentors/me/profile", { method: "PATCH", body: patch });
export const rejectWithReason = (sessionId: string, reason: string) =>
  call(`/mentor-sessions/${encodeURIComponent(sessionId)}/cancel`, { method: "POST", body: { reason } });

const fmt = (at: string, options: Intl.DateTimeFormatOptions) =>
  new Date(at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", ...options });

/** "10 Des 2026". */
export const formatDay = (at: string) => fmt(at, { day: "numeric", month: "short", year: "numeric" });

/** "11 Des, 19.00". */
export const formatDue = (at: string) =>
  `${fmt(at, { day: "numeric", month: "short" })}, ${fmt(at, { hour: "2-digit", minute: "2-digit", hour12: false }).replace(":", ".")}`;

/** "27 Nov – 3 Des", periode honor Jumat–Kamis. Batas akhir bersifat eksklusif, jadi dikurangi 1 hari. */
export function formatPeriod(start: string, end: string) {
  const last = new Date(new Date(end).getTime() - 24 * 3_600_000).toISOString();
  return `${fmt(start, { day: "numeric", month: "short" })} – ${fmt(last, { day: "numeric", month: "short" })}`;
}

export const rupiah = (value: number) => `Rp${value.toLocaleString("id-ID")}`;

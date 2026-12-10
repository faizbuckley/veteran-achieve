import type { AuthUser } from "@/context/AuthContext";
import { ApiError } from "@/lib/lobbies";
import type { MentorTier, TopicKey } from "@/lib/mentors";

export type SessionStage = "IDE" | "REVIEW";
export type RequestState = "MENUNGGU_MENTOR" | "USULAN_WAKTU";

interface SlotTime {
  startsAt: string;
  endsAt: string;
}

export interface MentorRequest {
  id: string;
  stage: SessionStage;
  state: RequestState;
  respondBy: string | null;
  slot: SlotTime;
  proposedSlotId: string | null;
  buyerName: string;
  buyerNote: string | null;
  buyerNoteUpdatedAt: string | null;
}

export interface MentorScheduleItem {
  id: string;
  stage: SessionStage;
  slot: SlotTime;
  buyerName: string;
}

export type MentorSessionState = RequestState | "TERKONFIRMASI" | "SELESAI" | "HANGUS";

/** Satu sesi dalam paket pembeli, dilihat dari sisi mentor. */
export interface MentorBuyerSession {
  id: string;
  stage: SessionStage;
  state: MentorSessionState;
  respondBy: string | null;
  meetUrl: string | null;
  rating: number | null;
  proposedSlotId: string | null;
  slot: SlotTime;
}

/** Paket Sesi Mentoring milik satu pembeli. Privasi: hanya nama, fakultas, lomba, catatan (FR-84). */
export interface MentorBuyer {
  mentoringId: string;
  status: "ACTIVE" | "COMPLETED" | "HANGUS";
  messageDeadline: string | null;
  buyerName: string;
  buyerFaculty: string | null;
  competition: string | null;
  buyerNote: string | null;
  buyerNoteUpdatedAt: string | null;
  sessions: MentorBuyerSession[];
}

export interface MentorSlot extends SlotTime {
  id: string;
  booked: boolean;
}

export interface MentorChecklist {
  weeklyQuota: boolean;
  availability: boolean;
  topics: boolean;
  competitions: boolean;
  meetUrl: boolean;
}

/** GET /mentors/me. */
export interface OwnMentor {
  id: string;
  name: string;
  avatarUrl: string | null;
  tier: MentorTier;
  price: number;
  weeklyQuota: number;
  paused: boolean;
  cards: {
    sessionsThisWeek: { used: number; capacity: number };
    rating: { average: number; count: number; label: string | null };
    honorThisWeek: number;
    pendingRequests: { count: number; oldestRespondBy: string | null };
  };
  requests: MentorRequest[];
  schedule: MentorScheduleItem[];
  /** Kartu sesi per pembeli; opsional supaya aman bila API lama belum mengirimnya. */
  buyers?: MentorBuyer[];
  /** Sambungan Google Calendar untuk link Meet otomatis (FR-26). */
  calendar?: { connected: boolean; email: string | null };
  topics: { key: TopicKey | null; note: string | null }[];
  competitions: { id: string; title: string }[];
  slots: MentorSlot[];
  checklist: MentorChecklist;
}

export const STAGE_LABEL: Record<SessionStage, string> = {
  IDE: "Sesi 1 · Tahap Ide",
  REVIEW: "Sesi 2 · Review",
};

export const CHECKLIST_LABEL: Record<keyof MentorChecklist, string> = {
  weeklyQuota: "Kapasitas sesi mingguan lebih dari 0",
  availability: "Minimal satu slot kosong di masa depan",
  topics: "Topik untuk kedua sesi",
  competitions: "Lomba yang kamu bimbing",
  meetUrl: "Link meeting default",
};

export function isMentor(user: AuthUser | null) {
  return Boolean(user?.roles?.some((r) => (typeof r === "string" ? r : r.role) === "MENTOR"));
}

async function request<T>(path: string, init?: { method: "POST" | "PUT" | "DELETE"; body?: unknown }): Promise<T | null> {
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
    throw new ApiError(
      detail || error?.message || `Gagal menghubungi server (${response.status})`,
      response.status,
      error?.code,
    );
  }
  return json as T;
}

type One<T> = { data: T };

export const getOwnMentor = async () => (await request<One<OwnMentor>>("/mentors/me"))!.data;

export const setAvailability = (patch: { weeklyQuota?: number; paused?: boolean }) =>
  request("/mentors/me/availability", { method: "PUT", body: patch });

export const setTopics = (topic1: { key: TopicKey; note?: string }, topic2: { key: TopicKey; note?: string }) =>
  request("/mentors/me/topics", { method: "PUT", body: { topic1, topic2 } });

export const setMentorCompetitions = (kegiatanIds: string[]) =>
  request("/mentors/me/competitions", { method: "PUT", body: { kegiatanIds } });

export const addSlot = (startsAt: Date) =>
  request("/mentors/me/slots", { method: "POST", body: { startsAt: startsAt.toISOString() } });

export const removeSlot = (slotId: string) =>
  request(`/mentors/me/slots/${encodeURIComponent(slotId)}`, { method: "DELETE" });

export const acceptRequest = (sessionId: string, meetUrl?: string) =>
  request(`/mentor-sessions/${encodeURIComponent(sessionId)}/accept`, { method: "POST", body: meetUrl ? { meetUrl } : {} });

export const proposeTime = (sessionId: string, slotId: string) =>
  request(`/mentor-sessions/${encodeURIComponent(sessionId)}/propose`, { method: "POST", body: { slotId } });

export const cancelSession = (sessionId: string) =>
  request(`/mentor-sessions/${encodeURIComponent(sessionId)}/cancel`, { method: "POST" });

export const completeSession = (sessionId: string, attended: boolean) =>
  request(`/mentor-sessions/${encodeURIComponent(sessionId)}/complete`, { method: "POST", body: { attended } });


export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
const JAKARTA = 7 * HOUR;

export function jakarta(at: Date | string | number) {
  const local = new Date(new Date(at).getTime() + JAKARTA);
  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth(),
    date: local.getUTCDate(),
    weekday: (local.getUTCDay() + 6) % 7,
    hour: local.getUTCHours(),
    minute: local.getUTCMinutes(),
  };
}

/** Senin 00.00 WIB minggu yang memuat `at`. */
export function weekStart(at: number) {
  const j = jakarta(at);
  return Date.UTC(j.year, j.month, j.date - j.weekday) - JAKARTA;
}

/** Waktu WIB: tanggal minggu ini + jam. */
export const slotTime = (week: number, weekday: number, hour: number) => week + weekday * DAY + hour * HOUR;

const fmt = (at: number | string, options: Intl.DateTimeFormatOptions) =>
  new Date(at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", ...options });

export const formatHour = (at: number | string) =>
  fmt(at, { hour: "2-digit", minute: "2-digit", hour12: false }).replace(":", ".");

/** "Kamis, 12 Des 2026 · 19.00–20.00 WIB". */
export function formatSlotRange(slot: SlotTime) {
  const day = fmt(slot.startsAt, { weekday: "long", day: "numeric", month: "short", year: "numeric" });
  return `${day} · ${formatHour(slot.startsAt)}–${formatHour(slot.endsAt)} WIB`;
}

/** "11 Des, 19.00 WIB". */
export const formatDeadline = (at: string) => `${fmt(at, { day: "numeric", month: "short" })}, ${formatHour(at)} WIB`;

/** "9 – 15 Des 2026". */
export function formatWeek(start: number) {
  const end = start + 6 * DAY;
  const a = jakarta(start);
  const b = jakarta(end);
  const first = a.month === b.month ? String(a.date) : fmt(start, { day: "numeric", month: "short" });
  return `${first} – ${fmt(end, { day: "numeric", month: "short", year: "numeric" })}`;
}

/** "23 jam 40 menit". */
export function formatRemaining(ms: number) {
  if (ms <= 0) return "Lewat batas";
  const minutes = Math.floor(ms / 60_000);
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours} jam ${minutes % 60} menit` : `${minutes} menit`;
}

export const formatRupiah = (value: number) => `Rp${value.toLocaleString("id-ID")}`;

/** Isi atau ganti link meeting sesi yang sudah terkonfirmasi. */
export const setSessionMeetUrl = (sessionId: string, meetUrl: string) =>
  request(`/mentor-sessions/${encodeURIComponent(sessionId)}/meet-url`, { method: "PUT", body: { meetUrl } });

/** Hasil generate link Meet dari Google Calendar mentor. */
export interface GeneratedMeet {
  id: string;
  stage: SessionStage;
  slot: SlotTime;
  meetUrl: string;
  reused: boolean;
  htmlLink?: string | null;
}

export const generateMeet = async (sessionId: string) =>
  (await request<One<GeneratedMeet>>(`/mentor-sessions/${encodeURIComponent(sessionId)}/generate-meet`, { method: "POST" }))!.data;

export const disconnectCalendar = () => request("/mentors/me/calendar", { method: "DELETE" });

/** Halaman izin Google Calendar (navigasi penuh, bukan fetch). */
export const calendarConnectUrl = (returnTo = "/mentor#sesi-pembeli") =>
  `/api/auth/google/calendar?returnTo=${encodeURIComponent(returnTo)}`;

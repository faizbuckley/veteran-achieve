// Satu-satunya pintu data lobby untuk UI, langsung dari API (docs/api.md, bagian Lobby).

import type { ResultRank } from "@/lib/profile";

export type LobbyStatus = "OPEN" | "READY" | "FULL" | "LOCKED" | "DISBANDED";

export const STATUS_LABEL: Record<LobbyStatus, string> = {
  OPEN: "Terbuka",
  READY: "Siap dikonfirmasi",
  FULL: "Penuh",
  LOCKED: "Terkunci",
  DISBANDED: "Dibubarkan",
};

interface Named {
  id: number;
  name: string;
}

export interface LobbyCardData {
  id: string;
  teamName: string;
  status: LobbyStatus;
  slots: number;
  filledSlots: number;
  openRoles: string[];
  kegiatan: { id: string; title: string };
}

export interface MyLobby extends LobbyCardData {
  me: { isHost: boolean; status: string; origin: string };
}

/** Status lobby dilihat dari sisi saya: undangan dan permintaan yang menunggu didahulukan. */
export function myLobbyStatusLabel(lobby: MyLobby): string {
  if (lobby.me.status === "PENDING") {
    return lobby.me.origin === "INVITE" ? "Kamu diundang" : "Menunggu persetujuan";
  }
  return STATUS_LABEL[lobby.status];
}

// Lomba Saya (FR-60 to 62): bentuk data mengikuti myCompetitions di apps/api/src/services/reports.ts.
export type ReportKind = "REGISTERED" | "STAGE" | "RESULT";

export interface TeamReport {
  id: string;
  kind: ReportKind;
  stageName: string | null;
  rank: ResultRank | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewNote: string | null;
  createdAt: string;
  hasFile: boolean;
}

export interface MyCompetition {
  lobby: { id: string; teamName: string };
  kegiatan: { id: string; title: string; deadline: string | null; announcementAt: string | null };
  /** Pindah ke SELESAI setelah tanggal pengumuman lewat. */
  tab: "BERJALAN" | "SELESAI";
  reports: TeamReport[];
}

export interface Person {
  userId: string;
  name: string;
  avatarUrl: string | null;
  faculty: (Named & { code?: string | null }) | null;
  studyProgram: Named | null;
  role: string | null;
}

export interface LobbyDetail extends LobbyCardData {
  /** Belum dikirim API; tampil otomatis begitu backend menambahkannya. */
  description?: string | null;
  members: (Person & { ready: boolean; isHost: boolean; email?: string })[];
  me: {
    isHost: boolean;
    status: string;
    origin: string;
    role: string | null;
    reason: string | null;
  } | null;
  /** Hanya dikirim untuk host. */
  pending?: (Person & { origin: "REQUEST" | "INVITE"; note: string | null })[];
}

export interface PublicProfile {
  name: string;
  angkatan: number | null;
  faculty: (Named & { code?: string | null }) | null;
  studyProgram: Named | null;
  skillProfile: { mainRole: string; skills: string[]; portfolio: string | null } | null;
}

export interface TeamEvent {
  id: string;
  title: string;
  teamSizeMax: number;
  teamSizeMin?: number | null;
  category: Named | null;
  /** Cabang lomba (FR-79). Kosong untuk lomba lama tanpa cabang. */
  tracks?: { id: string; name: string; minMembers: number; maxMembers: number }[];
}

export interface UserResult {
  id: string;
  name: string;
  mainRole: string;
  faculty: (Named & { code?: string | null }) | null;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  // Unggahan berkas dikirim apa adanya; browser yang mengisi Content-Type multipart.
  const form = body instanceof FormData;
  const response = await fetch(`/api${path}`, {
    method: body === undefined ? "GET" : "POST",
    credentials: "include",
    // GET tetap boleh disimpan browser tetapi selalu dicek ulang (ETag untuk polling).
    cache: "no-cache",
    ...(body !== undefined && {
      headers: form ? undefined : { "Content-Type": "application/json" },
      body: form ? body : JSON.stringify(body),
    }),
  });
  const json = await response.json().catch(() => null);
  if (!response.ok || !json) {
    const error = json?.error;
    // Pesan per field lebih berguna daripada "Input tidak valid".
    const detail = error?.fields ? Object.values(error.fields).join(" ") : "";
    throw new ApiError(
      detail || error?.message || `Gagal menghubungi server (${response.status})`,
      response.status,
      error?.code,
    );
  }
  return json as T;
}

type Page<T> = { data: T[]; meta: { totalPages: number } };
type One<T> = { data: T };

// API belum mendukung pencarian teks, jadi semua halaman diambil lalu disaring di FE.
async function allPages<T>(path: string): Promise<T[]> {
  const base = `${path}${path.includes("?") ? "&" : "?"}limit=50&page=`;
  const first = await request<Page<T>>(`${base}1`);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.meta.totalPages - 1) }, (_, i) =>
      request<Page<T>>(`${base}${i + 2}`),
    ),
  );
  return [first, ...rest].flatMap((page) => page.data);
}

export const getOpenLobbies = () => allPages<LobbyCardData>("/lobbies");

export const getTeamEvents = () => allPages<TeamEvent>("/kegiatan?jenis=LOMBA&tipePeserta=TIM");

export const getEvent = async (id: string) =>
  (await request<One<TeamEvent>>(`/kegiatan/${encodeURIComponent(id)}`)).data;

export const getMainRole = async () =>
  (await request<One<{ skillProfile: { mainRole: string } | null }>>("/me")).data.skillProfile
    ?.mainRole ?? null;

/** Lobby yang saya ikuti atau tunggu; yang sudah diterima didahulukan. */
export async function getMyLobbies(): Promise<MyLobby[]> {
  const all = await allPages<MyLobby>("/me/lobbies");
  return all
    .filter(
      (lobby) => lobby.status !== "DISBANDED" && ["ACCEPTED", "PENDING"].includes(lobby.me.status),
    )
    .sort((a, b) => Number(b.me.status === "ACCEPTED") - Number(a.me.status === "ACCEPTED"));
}

/** Tim terkunci yang saya ikuti. */
export const getMyCompetitions = async () =>
  (await request<One<MyCompetition[]>>("/me/competitions")).data;

/** Multipart: kind, stageName, rank, file. */
export const submitReport = async (lobbyId: string, form: FormData) =>
  (await request<One<{ id: string }>>(`/lobbies/${encodeURIComponent(lobbyId)}/reports`, form)).data;

export const reportFileUrl = (reportId: string) => `/api/reports/${encodeURIComponent(reportId)}/file`;

export const getLobby = async (id: string) =>
  (await request<One<LobbyDetail>>(`/lobbies/${encodeURIComponent(id)}`)).data;

/** Semua aksi lobby membalas detail terbaru. */
export const lobbyAction = async (id: string, action: string, body: unknown = {}) =>
  (await request<One<LobbyDetail>>(`/lobbies/${encodeURIComponent(id)}/${action}`, body)).data;

export const createLobby = async (input: {
  kegiatanId: string;
  trackId?: string;
  teamName: string;
  slots: number;
  rolesNeeded: string[];
}) => (await request<One<LobbyDetail>>("/lobbies", input)).data;

export const searchUsers = async (q: string) =>
  (await request<Page<UserResult>>(`/users?limit=10&q=${encodeURIComponent(q)}`)).data;

export const getProfile = async (userId: string) =>
  (await request<One<PublicProfile>>(`/users/${encodeURIComponent(userId)}`)).data;

import type { AuthUser } from "@/context/AuthContext";
import { ApiError } from "@/lib/lobbies";
import type { MentorTier } from "@/lib/mentors";

export type ApplicationStatus = "PENDING" | "APPROVED" | "REJECTED";
export type ReportStatus = "PENDING" | "APPROVED" | "REJECTED";
export type TransactionStatus = "PENDING" | "PAID" | "FAILED" | "EXPIRED";
export type PayoutStatus = "BELUM_DIBAYAR" | "SUDAH_DIBAYAR";
export type KegiatanJenis = "LOMBA" | "SEMINAR";
export type KegiatanStatus = "AKTIF" | "DRAF" | "SELESAI";
export type ResultRank = "JUARA_1" | "JUARA_2" | "JUARA_3" | "HARAPAN" | "FINALIS" | "PESERTA";
export type Role = "PARTICIPANT" | "MENTOR" | "ADMIN";

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paged<T> {
  data: T[];
  meta: PageMeta;
}

/** Akun dengan peran ADMIN. */
export function isAdmin(user: AuthUser | null) {
  return Boolean(user?.roles?.some((r) => (typeof r === "string" ? r : r.role) === "ADMIN"));
}

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export class AdminApiError extends ApiError {
  constructor(
    message: string,
    status: number,
    code?: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message, status, code);
  }
}

async function request<T>(path: string, init?: { method?: Method; body?: unknown }): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: init?.method ?? "GET",
    credentials: "include",
    cache: "no-store",
    ...(init?.body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(init.body),
    }),
  });
  if (response.status === 204) return undefined as T;
  const json = await response.json().catch(() => null);
  if (!response.ok || !json) {
    const error = json?.error;
    const detail = error?.fields ? Object.values(error.fields).join(" ") : "";
    throw new AdminApiError(
      detail || error?.message || `Gagal menghubungi server (${response.status})`,
      response.status,
      error?.code,
      error?.fields ?? {},
    );
  }
  return json as T;
}

const qs = (params: Record<string, string | number | boolean | undefined | null>) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

const data = async <T>(promise: Promise<{ data: T }>) => (await promise).data;

// ---------- Overview ----------

export type OverviewPeriod = "7d" | "month" | "3m";

/** Nilai periode berjalan dan nilai di periode pembanding. */
export interface Compared {
  value: number;
  previous: number;
}

export interface OverviewQueueLomba {
  id: string;
  title: string;
  organizer: string;
  category: string | null;
  deadline: string | null;
  createdAt: string;
  /** Kategori master yang cocok dengan pilihan pengaju; null berarti admin memilih di halaman Tinjau. */
  suggestedCategoryId: number | null;
}

export interface OverviewQueueMentor {
  id: string;
  fullName: string;
  fields: string[];
  currentStatus: "BEKERJA" | "MAHASISWA";
  campusName: string | null;
  company: string | null;
  createdAt: string;
}

export interface OverviewQueueResult {
  id: string;
  rank: ResultRank | null;
  createdAt: string;
  teamName: string;
  kegiatanTitle: string;
}

export interface OverviewSession {
  id: string;
  state: "TERKONFIRMASI" | "SELESAI";
  startsAt: string;
  endsAt: string;
  participant: string;
  team: string | null;
  mentor: string;
}

export interface Overview {
  period: OverviewPeriod;
  generatedAt: string;
  window: { from: string; to: string };
  metrics: {
    activeLomba: Compared;
    teamsFormed: Compared;
    sessions: { open: number; today: number };
    queue: { total: number; lomba: number; mentor: number; results: number };
  };
  trend: {
    unit: "day" | "week" | "month";
    buckets: { start: string; users: number; teams: number }[];
    users: { current: number; previous: number };
    teams: { current: number; previous: number };
  };
  categories: { id: number | null; name: string; count: number }[];
  queue: { lomba: OverviewQueueLomba[]; mentor: OverviewQueueMentor[]; results: OverviewQueueResult[] };
  sessions: { weekStart: string; days: { date: string; count: number }[]; today: OverviewSession[] };
  payments: { total: number; count: number; failed24h: number };
}

export const getOverview = (period: OverviewPeriod) =>
  data(request<{ data: Overview }>(`/admin/overview${qs({ period })}`));

// ---------- Pengajuan mentor ----------

export interface MentorApplicationSummary {
  id: string;
  createdAt: string;
  status: ApplicationStatus;
  fullName: string;
  email: string;
  whatsapp: string;
  currentStatus: "BEKERJA" | "MAHASISWA";
  campusName: string | null;
  company: string | null;
  jobRole: string | null;
  fields: string[];
  tier: MentorTier | null;
  weeklyQuota: number | null;
  reviewNote: string | null;
  files: { photo: boolean; cv: boolean; proof: boolean };
  userId: string | null;
}

export interface MentorApplicationDetail extends MentorApplicationSummary {
  motivation: string;
  achievements: { title: string; evidenceUrl: string | null }[];
  /** Hanya pengajuan lama (sebelum PRD v0.12); form baru tidak meminta jadwal dan link meeting. */
  availability: string | null;
  meetUrl: string | null;
  portfolioUrl: string | null;
  nim: string | null;
  campusEmail: string | null;
  semester: number | null;
  gender: string | null;
  reason: string | null;
}

export const listApplications = (params: { status?: ApplicationStatus; q?: string; page?: number; limit?: number }) =>
  request<Paged<MentorApplicationSummary>>(`/admin/mentor-applications${qs({ limit: 50, ...params })}`);

export const getApplication = (id: string) =>
  data(request<{ data: MentorApplicationDetail }>(`/admin/mentor-applications/${encodeURIComponent(id)}`));

export const applicationFileUrl = (id: string, kind: "photo" | "cv" | "proof") =>
  `/api/admin/mentor-applications/${encodeURIComponent(id)}/files/${kind}`;

export const approveApplication = (id: string, body: { tier: MentorTier; reason?: string }) =>
  request(`/admin/mentor-applications/${encodeURIComponent(id)}/approve`, { method: "POST", body });

export const rejectApplication = (id: string, reason: string) =>
  request(`/admin/mentor-applications/${encodeURIComponent(id)}/reject`, { method: "POST", body: { reason } });

export function applicantStatus(app: Pick<MentorApplicationSummary, "currentStatus" | "campusName" | "jobRole" | "company">) {
  if (app.currentStatus === "BEKERJA") {
    const detail = app.jobRole || app.company;
    return detail ? `Praktisi · ${detail}` : "Praktisi";
  }
  return app.campusName === "UPN Veteran Jakarta" ? "Mahasiswa UPNVJ" : "Mahasiswa kampus lain";
}

// ---------- Mentor & tier ----------

export const TIER_PRICE: Record<MentorTier, number> = { BUDDY: 60_000, ACE: 80_000, VETERAN: 110_000 };
export const TIERS: MentorTier[] = ["BUDDY", "ACE", "VETERAN"];

export interface AdminMentor {
  id: string;
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  tier: MentorTier;
  price: number;
  ratingAvg: number;
  ratingCount: number;
  weeklyQuota: number;
  paused: boolean;
  active: boolean;
  reason: string | null;
}

export type MentorFilter = MentorTier | "INACTIVE";

export const listMentors = (params: { q?: string; filter?: MentorFilter; page?: number }) =>
  request<Paged<AdminMentor>>(
    `/admin/mentors${qs({
      q: params.q,
      page: params.page,
      limit: 50,
      tier: params.filter && params.filter !== "INACTIVE" ? params.filter : undefined,
      active: params.filter === "INACTIVE" ? "false" : undefined,
    })}`,
  );

export const updateMentor = (id: string, body: { tier?: MentorTier; reason?: string; active?: boolean; note?: string }) =>
  request(`/admin/mentors/${encodeURIComponent(id)}`, { method: "PATCH", body });

// ---------- Pengguna & akses ----------

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  roles: Role[];
  createdAt: string;
  campus: string | null;
  mentorTier: MentorTier | null;
  hostedTeams: string[];
  plan: { code: string; name: string; endsAt: string | null };
}

export const listUsers = (params: { q?: string; role?: Role; page?: number }) =>
  request<Paged<AdminUser>>(`/admin/users${qs({ limit: 50, ...params })}`);

export const setAdminRole = (id: string, admin: boolean) =>
  request(`/admin/users/${encodeURIComponent(id)}/admin`, { method: "PUT", body: { admin } });

// ---------- Kelola lomba & seminar ----------

export interface AdminKegiatan {
  id: string;
  jenis: KegiatanJenis;
  title: string;
  organizer: string;
  description: string;
  mode: "ONLINE" | "OFFLINE" | "HYBRID";
  fee: number;
  registerUrl: string;
  posterUrl: string | null;
  published: boolean;
  visibleUntil: string;
  categoryId: number | null;
  category: { id: number; name: string } | null;
  tingkat: "KAMPUS" | "REGIONAL" | "NASIONAL" | "INTERNASIONAL" | null;
  deadline: string | null;
  tipePeserta: "INDIVIDU" | "TIM" | null;
  teamSizeMin: number | null;
  teamSizeMax: number | null;
  registrationOpenAt: string | null;
  announcementAt: string | null;
  region: "JABODETABEK" | "JAWA" | "LUAR_JAWA" | null;
  requirements: string | null;
  timeline: { label: string; date: string }[];
  guidebookUrl: string | null;
  prizePool: number | null;
  speaker: string | null;
  location: string | null;
  startsAt: string | null;
  createdAt: string;
  _count?: { lobbies: number };
}

export type KegiatanPage = Paged<AdminKegiatan> & { meta: PageMeta & { counts: Record<KegiatanJenis, number> } };

export const listKegiatan = (params: { jenis: KegiatanJenis; status?: KegiatanStatus; q?: string; page?: number }) =>
  request<KegiatanPage>(`/admin/kegiatan${qs({ limit: 50, ...params })}`);

export const getKegiatan = (id: string) =>
  data(request<{ data: AdminKegiatan }>(`/admin/kegiatan/${encodeURIComponent(id)}`));

export const createKegiatan = (body: Record<string, unknown>) =>
  data(request<{ data: AdminKegiatan }>("/admin/kegiatan", { method: "POST", body }));

export const updateKegiatan = (id: string, body: Record<string, unknown>) =>
  data(request<{ data: AdminKegiatan }>(`/admin/kegiatan/${encodeURIComponent(id)}`, { method: "PATCH", body }));

export const publishKegiatan = (id: string, published: boolean) =>
  data(request<{ data: AdminKegiatan }>(`/admin/kegiatan/${encodeURIComponent(id)}/publish`, { method: "POST", body: { published } }));

export const deleteKegiatan = (id: string) =>
  request(`/admin/kegiatan/${encodeURIComponent(id)}`, { method: "DELETE" });

export const getCategories = () => data(request<{ data: { id: number; name: string }[] }>("/categories"));

// ---------- Cabang lomba (FR-79) ----------

export interface AdminTrack {
  id: string;
  name: string;
  description: string;
  minMembers: number;
  maxMembers: number;
  fee: number;
  prizePool: number | null;
  guidebookUrl: string | null;
  _count: { lobbies: number };
}

export interface TrackInput {
  name: string;
  minMembers: number;
  maxMembers: number;
  fee: number;
  prizePool: number | null;
}

const tracksPath = (kegiatanId: string) => `/admin/kegiatan/${encodeURIComponent(kegiatanId)}/tracks`;

export const listTracks = (kegiatanId: string) => data(request<{ data: AdminTrack[] }>(tracksPath(kegiatanId)));

export const createTrack = (kegiatanId: string, body: TrackInput) =>
  data(request<{ data: AdminTrack }>(tracksPath(kegiatanId), { method: "POST", body }));

export const updateTrack = (kegiatanId: string, trackId: string, body: Partial<TrackInput>) =>
  data(request<{ data: AdminTrack }>(`${tracksPath(kegiatanId)}/${encodeURIComponent(trackId)}`, { method: "PATCH", body }));

export const deleteTrack = (kegiatanId: string, trackId: string) =>
  request(`${tracksPath(kegiatanId)}/${encodeURIComponent(trackId)}`, { method: "DELETE" });

// ---------- Pengajuan lomba publik (FR-36, FR-78) ----------

export type SubmissionStatus = "MENUNGGU" | "DISETUJUI" | "DITOLAK";

export interface AdminSubmissionRow {
  id: string;
  status: SubmissionStatus;
  title: string;
  organizer: string;
  company: string;
  workEmail: string;
  createdAt: string;
  reviewedAt: string | null;
  rejectReason: string | null;
  trackCount: number;
}

export interface AdminSubmissionTrack {
  id: string;
  name: string;
  category: string | null;
  description: string;
  requirements: string;
  minMembers: number;
  maxMembers: number;
  slotTim: number | null;
  fee: number;
  prizePool: number | null;
  mode: "ONLINE" | "OFFLINE" | "HYBRID";
  region: "JABODETABEK" | "JAWA" | "LUAR_JAWA" | null;
  deadline: string;
  registerUrl: string;
  guidebookUrl: string | null;
}

export interface AdminSubmission {
  id: string;
  status: SubmissionStatus;
  firstName: string;
  lastName: string;
  company: string;
  organization: string | null;
  workEmail: string;
  phone: string;
  title: string;
  organizer: string;
  tingkat: "KAMPUS" | "REGIONAL" | "NASIONAL" | "INTERNASIONAL";
  description: string;
  registrationOpenAt: string;
  announcementAt: string;
  /** Null bila pengaju tidak mengisi jadwal. */
  timeline: { label: string; date: string }[] | null;
  instagramUrl: string | null;
  hasPoster: boolean;
  rejectReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  kegiatanId: string | null;
  tracks: AdminSubmissionTrack[];
  similar: { id: string; title: string; registerUrl: string; published: boolean; visibleUntil: string }[];
}

export const listSubmissions = (params: { status?: SubmissionStatus; q?: string; page?: number; limit?: number }) =>
  request<Paged<AdminSubmissionRow>>(`/admin/submissions${qs({ limit: 20, ...params })}`);

export const getSubmission = (id: string) =>
  data(request<{ data: AdminSubmission }>(`/admin/submissions/${encodeURIComponent(id)}`));

export const approveSubmission = (id: string, categoryId: number) =>
  data(
    request<{ data: { kegiatanId: string } }>(`/admin/submissions/${encodeURIComponent(id)}/approve`, {
      method: "POST",
      body: { categoryId },
    }),
  );

export const rejectSubmission = (id: string, reason: string) =>
  data(
    request<{ data: { status: "DITOLAK" } }>(`/admin/submissions/${encodeURIComponent(id)}/reject`, {
      method: "POST",
      body: { reason },
    }),
  );

export function kegiatanStatus(item: Pick<AdminKegiatan, "published" | "visibleUntil">, now = Date.now()): KegiatanStatus {
  if (new Date(item.visibleUntil).getTime() < now) return "SELESAI";
  return item.published ? "AKTIF" : "DRAF";
}

// ---------- Verifikasi hasil ----------

export interface AdminReport {
  id: string;
  kind: "REGISTERED" | "STAGE" | "RESULT";
  stageName: string | null;
  rank: ResultRank | null;
  status: ReportStatus;
  reviewNote: string | null;
  createdAt: string;
  lobby: { id: string; teamName: string };
  kegiatan: { id: string; title: string };
  reportedBy: { id: string; name: string };
  hasFile: boolean;
}

export const listResultReports = (params: { status?: ReportStatus; q?: string; page?: number; limit?: number }) =>
  request<Paged<AdminReport>>(`/admin/team-reports${qs({ kind: "RESULT", limit: 50, ...params })}`);

export const approveReport = (id: string) =>
  request(`/admin/team-reports/${encodeURIComponent(id)}/approve`, { method: "POST" });

export const rejectReport = (id: string, reason: string) =>
  request(`/admin/team-reports/${encodeURIComponent(id)}/reject`, { method: "POST", body: { reason } });

export const reportFileUrl = (id: string) => `/api/reports/${encodeURIComponent(id)}/file`;

export const RANK_LABEL: Record<ResultRank, string> = {
  JUARA_1: "Juara 1",
  JUARA_2: "Juara 2",
  JUARA_3: "Juara 3",
  HARAPAN: "Harapan",
  FINALIS: "Finalis",
  PESERTA: "Peserta",
};

// ---------- Transaksi ----------

export interface AdminTransaction {
  orderId: string;
  amount: number;
  discount: number;
  mentoringId: string | null;
  jenis: "SERGEANT" | "CAPTAIN" | "CHAMPION" | "SESI_MENTORING";
  status: TransactionStatus;
  createdAt: string;
  paidAt: string | null;
  gatewayRef: string | null;
  user: { id: string; name: string; email: string };
  plan: { code: string; name: string } | null;
  lastWebhookAt: string | null;
}

export interface AdminTransactionDetail extends AdminTransaction {
  coupon: { amount: number; expiresAt: string; usedAt: string | null } | null;
  webhooks: { id: string; eventKey: string; status: string | null; signatureValid: boolean; receivedAt: string }[];
}

export const listTransactions = (params: { status?: TransactionStatus; q?: string; page?: number }) =>
  request<Paged<AdminTransaction>>(`/admin/transactions${qs({ limit: 50, ...params })}`);

export const getTransaction = (orderId: string) =>
  data(request<{ data: AdminTransactionDetail }>(`/admin/transactions/${encodeURIComponent(orderId)}`));

export const TRANSACTION_LABEL: Record<TransactionStatus, string> = {
  PAID: "Berhasil",
  PENDING: "Menunggu",
  FAILED: "Gagal",
  EXPIRED: "Kedaluwarsa",
};

// ---------- Rekap honor ----------

export interface AdminPayout {
  id: string;
  periodStart: string;
  periodEnd: string;
  gross: number;
  platformFee: number;
  honorTotal: number;
  status: PayoutStatus;
  paidAt: string | null;
  mentorId: string;
  mentorName: string;
  mentorTier: MentorTier;
  sessionCount: number;
}

export const listPayouts = (status?: PayoutStatus) =>
  data(request<{ data: AdminPayout[] }>(`/admin/mentor-payouts${qs({ status })}`));

export const markPayoutPaid = (id: string) =>
  request(`/admin/mentor-payouts/${encodeURIComponent(id)}/paid`, { method: "POST" });

// ---------- Format ----------

const fmt = (at: string | number | Date, options: Intl.DateTimeFormatOptions) =>
  new Date(at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", ...options });

/** "10 Des 2026". */
export const formatDay = (at: string | null | undefined) =>
  at ? fmt(at, { day: "numeric", month: "short", year: "numeric" }) : "—";

/** "12 Des · 19.02". */
export const formatDayTime = (at: string | null | undefined) =>
  at
    ? `${fmt(at, { day: "numeric", month: "short" })} · ${fmt(at, { hour: "2-digit", minute: "2-digit", hour12: false }).replace(":", ".")}`
    : "—";

export function formatPeriod(start: string, endExclusive: string) {
  const end = new Date(new Date(endExclusive).getTime() - 24 * 3_600_000);
  const a = fmt(start, { month: "short" });
  const b = fmt(end, { month: "short" });
  const startText = a === b ? fmt(start, { day: "numeric" }) : fmt(start, { day: "numeric", month: "short" });
  return `${startText} – ${fmt(end, { day: "numeric", month: "short" })}`;
}

export const formatRupiah = (value: number) => `Rp${value.toLocaleString("id-ID")}`;

/** Unduh daftar sebagai CSV di browser. */
export function downloadCsv(filename: string, header: string[], rows: (string | number)[][]) {
  const escape = (value: string | number) => {
    const text = String(value);
    return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const body = [header, ...rows].map((row) => row.map(escape).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([`﻿${body}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

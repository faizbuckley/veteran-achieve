// Data Cari Mentor dan Sesi Mentoring. Bentuk datanya mengikuti apps/api/src/services/mentoring.ts.
import { ApiError } from "@/lib/lobbies";

export type MentorTier = "BUDDY" | "ACE" | "VETERAN";
export type MentorAvailability = "TERSEDIA" | "PENUH" | "JEDA";
export type MentoringStatus = "PENDING_PAYMENT" | "ACTIVE" | "COMPLETED" | "HANGUS" | "DIBATALKAN";
export type TopicKey =
  | "KENALAN_BRAINSTORM"
  | "REVIEW_PROPOSAL"
  | "REVIEW_DECK"
  | "REVIEW_DESAIN"
  | "LATIHAN_PRESENTASI"
  | "KONSULTASI_BEBAS";

export const TIER_LABEL: Record<MentorTier, string> = {
  BUDDY: "Buddy",
  ACE: "Ace",
  VETERAN: "Veteran",
};

/** Arti tiap tier mentor. */
export const TIER_DESCRIPTION: Record<MentorTier, string> = {
  BUDDY: "Pernah ikut lomba, belum juara atau membimbing",
  ACE: "Pernah juara/finalis atau sudah membimbing tim",
  VETERAN: "Juara berulang/nasional atau praktisi yang sering membimbing",
};

/** Key topik dari PUT /mentors/me/topics. */
export const TOPIC_LABEL: Record<TopicKey, string> = {
  KENALAN_BRAINSTORM: "Kenalan dan brainstorm ide",
  REVIEW_PROPOSAL: "Review proposal",
  REVIEW_DECK: "Review pitch deck",
  REVIEW_DESAIN: "Review desain atau prototipe",
  LATIHAN_PRESENTASI: "Latihan presentasi",
  KONSULTASI_BEBAS: "Konsultasi bebas",
};

export const MENTORING_STATUS_LABEL: Record<MentoringStatus, string> = {
  PENDING_PAYMENT: "Menunggu pembayaran",
  ACTIVE: "Aktif",
  COMPLETED: "Selesai",
  HANGUS: "Hangus",
  DIBATALKAN: "Dibatalkan",
};

interface Named {
  id: string;
  title: string;
}

interface Slot {
  id: string;
  startsAt: string;
  endsAt: string;
}

/** Item GET /mentors. */
export interface MentorCardData {
  id: string;
  name: string;
  avatarUrl: string | null;
  tier: MentorTier;
  price: number;
  expertise: string[];
  bio: string;
  ratingAvg: number;
  ratingCount: number;
  /** Alasan tier dari admin; tampil sebagai alasan singkat di kartu. */
  reason: string | null;
  competitions: Named[];
  teamsGuided: number;
  freeThisWeek: number;
  availability: MentorAvailability;
  /** Belum dikirim API; tampil otomatis begitu backend menambahkannya. */
  nearestSlot?: Pick<Slot, "startsAt"> | null;
}

/** GET /mentors/:id. */
export interface MentorDetail extends Omit<MentorCardData, "competitions" | "nearestSlot"> {
  weeklyQuota: number;
  topics: { key: TopicKey | null; note: string | null }[];
  competitions: (Named & { deadline: string | null })[];
  freeSlots: Slot[];
}

export type SessionStage = "IDE" | "REVIEW";
/** State sesi di server. Sesi yang ditolak, dibatalkan mentor, atau kedaluwarsa dihapus server. */
export type SessionState = "MENUNGGU_MENTOR" | "USULAN_WAKTU" | "TERKONFIRMASI" | "SELESAI" | "HANGUS";

export interface MentoringSession {
  id: string;
  stage: SessionStage;
  state: SessionState;
  slot: { startsAt: string; endsAt: string } | null;
  respondBy: string | null;
  /** Slot usulan mentor saat state USULAN_WAKTU. */
  proposedSlotId?: string | null;
  /** Hanya terisi setelah jadwal terkonfirmasi. */
  meetUrl: string | null;
  rating: number | null;
}

/** Item GET /mentorings dan GET /mentorings/:id. */
export interface Mentoring {
  id: string;
  status: MentoringStatus;
  tier: MentorTier;
  price: number;
  messageDeadline: string | null;
  activatedAt: string | null;
  mentorName: string;
  sessions: MentoringSession[];
  buyerNote?: string | null;
  buyerNoteUpdatedAt?: string | null;
  /** Belum dikirim API; dipakai otomatis begitu backend menambahkannya. */
  mentorId?: string;
}

interface One<T> {
  data: T;
}

interface Page<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

async function request<T>(path: string, init?: { method: "POST" | "PUT"; body: unknown }): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: init?.method ?? "GET",
    credentials: "include",
    cache: "no-store",
    ...(init && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(init.body) }),
  });
  if (response.status === 204) return null as T;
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

/** Semua mentor yang tampil (API membatasi 50 per halaman). */
export async function getMentors(filter: { kegiatanId?: string; tier?: MentorTier } = {}) {
  const params = new URLSearchParams({ limit: "50" });
  if (filter.kegiatanId) params.set("kegiatanId", filter.kegiatanId);
  if (filter.tier) params.set("tier", filter.tier);
  const page = (n: number) => request<Page<MentorCardData>>(`/mentors?${params}&page=${n}`);
  const first = await page(1);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.meta.totalPages - 1) }, (_, i) => page(i + 2)),
  );
  return [first, ...rest].flatMap((p) => p.data);
}

/** `null` bila mentor tidak ada atau belum tampil di direktori. */
export async function getMentor(id: string): Promise<MentorDetail | null> {
  try {
    return (await request<One<MentorDetail>>(`/mentors/${encodeURIComponent(id)}`)).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export const getMyMentorings = async () => (await request<One<Mentoring[]>>("/mentorings")).data;

/** `null` bila pembelian tidak ada atau bukan milik akun ini. */
export async function getMentoring(id: string): Promise<Mentoring | null> {
  try {
    return (await request<One<Mentoring>>(`/mentorings/${encodeURIComponent(id)}`)).data;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 403)) return null;
    throw error;
  }
}

/**
 * Membuat pesanan berstatus PENDING_PAYMENT beserta transaksinya; kupon Champion dipakai otomatis.
 * Pembeli lalu dibawa ke `paymentUrl`. 409 bila masih ada Sesi Mentoring aktif atau kuota penuh.
 */
export const purchaseMentoring = async (input: { mentorId: string; lobbyId?: string }) =>
  (
    await request<
      One<{
        id: string;
        status: MentoringStatus;
        price: number;
        tier: MentorTier;
        orderId: string;
        paymentUrl: string;
        discount: number;
        amount: number;
      }>
    >(
      "/mentorings",
      { method: "POST", body: input },
    )
  ).data;

export const setMentoringNote = async (id: string, note: string) =>
  (
    await request<One<{ buyerNote: string }>>(`/mentorings/${encodeURIComponent(id)}/note`, {
      method: "PUT",
      body: { note },
    })
  ).data;

const sessionPath = (id: string, action: string) => `/mentoring-sessions/${encodeURIComponent(id)}/${action}`;

/** Minta sesi pada slot kosong mentor. Sesi 2 (REVIEW) baru bisa setelah sesi 1 diminta. */
export const requestSession = async (mentoringId: string, stage: SessionStage, slotId: string) =>
  (
    await request<One<{ id: string; state: SessionState }>>(
      `/mentorings/${encodeURIComponent(mentoringId)}/sessions`,
      { method: "POST", body: { stage, slotId } },
    )
  ).data;

/** Terima atau tolak usulan waktu mentor. Menolak menghapus permintaan, jadi slot bisa dipilih ulang. */
export const respondProposal = async (sessionId: string, accept: boolean) =>
  (await request<One<{ id: string; state: string }>>(sessionPath(sessionId, "proposal"), { method: "POST", body: { accept } }))
    .data;

/** Tarik permintaan yang belum terkonfirmasi. */
export const withdrawSession = async (sessionId: string) => {
  await request<null>(sessionPath(sessionId, "withdraw"), { method: "POST", body: {} });
};

/** Ulasan sekali per sesi yang sudah selesai. */
export const reviewSession = async (sessionId: string, rating: number, review?: string) =>
  (
    await request<One<{ id: string; rating: number }>>(sessionPath(sessionId, "review"), {
      method: "POST",
      body: review ? { rating, review } : { rating },
    })
  ).data;

/** Pembelian yang masih berjalan, sehingga akun belum bisa membeli lagi. */
export const isOpenMentoring = (m: Mentoring) => m.status === "PENDING_PAYMENT" || m.status === "ACTIVE";

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");
}

export const formatRating = (value: number) =>
  value.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** "Kam, 12 Des · 19.00" dalam waktu Jakarta. */
export function formatSlot(iso: string, withComma = true) {
  const date = new Date(iso);
  const day = date.toLocaleDateString("id-ID", { weekday: "short", timeZone: "Asia/Jakarta" });
  const dm = date.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
  const time = date
    .toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Jakarta" })
    .replace(":", ".");
  return `${day}${withComma ? "," : ""} ${dm} · ${time}`;
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
}

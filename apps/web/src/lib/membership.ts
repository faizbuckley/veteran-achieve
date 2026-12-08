// Pintu data Paket & Membership, langsung dari API (apps/api/src/routes/membership.ts).
// Status paket hanya berubah lewat webhook pembayaran di server; FE tidak pernah menebaknya.
import { ApiError } from "@/lib/lobbies";

/** Kode paket di tabel Plan. Captain/Contender memakai kode PRO di server. */
export type PlanCode = "FREE" | "PRO" | "CHAMPION";
/** Nilai `plan` yang diterima POST /membership/checkout. */
export type CheckoutPlan = "CAPTAIN" | "CHAMPION";
export type TransactionStatus = "PENDING" | "PAID" | "FAILED" | "EXPIRED";

export interface ServerPlan {
  code: PlanCode;
  name: string;
  price: number;
  durationDays: number;
  /** `null` berarti tanpa batas. */
  maxBookmarks: number | null;
  maxActiveLobbies: number | null;
}

export interface MentoringCoupon {
  id: string;
  amount: number;
  expiresAt: string;
}

export interface MyMembership {
  plan: Pick<ServerPlan, "code" | "name" | "maxBookmarks" | "maxActiveLobbies">;
  /** `null` untuk paket gratis. */
  endsAt: string | null;
  coupons: MentoringCoupon[];
}

/** Jenis pembelian dari server: paket membership, atau Sesi Mentoring. */
export type TransactionKind = "SERGEANT" | "CAPTAIN" | "CHAMPION" | "SESI_MENTORING";

export interface MembershipTransaction {
  orderId: string;
  /** Yang dibayar, sudah dipotong kupon. */
  amount: number;
  discount: number;
  status: TransactionStatus;
  paidAt: string | null;
  createdAt: string;
  /** Kosong untuk pembelian Sesi Mentoring. */
  plan: { code: PlanCode; name: string } | null;
  jenis: TransactionKind;
}

export interface TransactionDetail {
  orderId: string;
  amount: number;
  discount: number;
  status: TransactionStatus;
  paidAt: string | null;
  createdAt: string;
  plan: { code: PlanCode; name: string } | null;
  planName: string;
  jenis: TransactionKind;
}

export interface CheckoutResult {
  orderId: string;
  amount: number;
  planName: string;
  /** Halaman pembayaran dari server (saat ini simulasi internal). */
  paymentUrl: string;
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: body === undefined ? "GET" : "POST",
    credentials: "include",
    cache: "no-store",
    ...(body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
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
  return (json as { data: T }).data;
}

export const getPlans = () => request<ServerPlan[]>("/membership/plans");
export const getMyMembership = () => request<MyMembership>("/membership/me");
export const getTransactions = () => request<MembershipTransaction[]>("/membership/transactions");
export const getTransaction = (orderId: string) =>
  request<TransactionDetail>(`/membership/transactions/${encodeURIComponent(orderId)}`);
export const checkout = (plan: CheckoutPlan) => request<CheckoutResult>("/membership/checkout", { plan });
export const simulatePayment = (orderId: string, outcome: "success" | "failure") =>
  request<unknown>(`/payments/simulate/${encodeURIComponent(orderId)}`, { outcome });

/** Jumlah bookmark yang memakan kuota, dari GET /me (usage.bookmarks). */
export async function getBookmarkUsage(): Promise<number> {
  const me = await request<{ usage?: { bookmarks?: number } }>("/me");
  return me.usage?.bookmarks ?? 0;
}

interface LobbyRow {
  status: string;
  kegiatan: { deadline: string };
  me: { status: string };
}

/**
 * Lobby aktif yang memakan kuota. Aturannya sama dengan findBlocker di
 * apps/api/src/services/lobby-core.ts: anggota ACCEPTED, lobby OPEN/READY/FULL, deadline belum lewat.
 */
export async function getActiveLobbyCount(): Promise<number> {
  type Page = { data: LobbyRow[]; meta: { totalPages: number } };
  const page = (n: number) =>
    fetch(`/api/me/lobbies?limit=50&page=${n}`, { credentials: "include", cache: "no-store" }).then(
      async (res) => {
        if (!res.ok) throw new ApiError(`Gagal memuat lobby (${res.status})`, res.status);
        return (await res.json()) as Page;
      },
    );
  const first = await page(1);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.meta.totalPages - 1) }, (_, i) => page(i + 2)),
  );
  const now = Date.now();
  return [first, ...rest]
    .flatMap((p) => p.data)
    .filter(
      (lobby) =>
        lobby.me.status === "ACCEPTED" &&
        ["OPEN", "READY", "FULL"].includes(lobby.status) &&
        new Date(lobby.kegiatan.deadline).getTime() >= now,
    ).length;
}

export function formatDate(iso: string, style: "long" | "medium" = "long") {
  return new Date(iso).toLocaleDateString("id-ID", { dateStyle: style, timeZone: "Asia/Jakarta" });
}

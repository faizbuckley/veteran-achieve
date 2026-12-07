// Teks tampilan halaman Paket & Membership (Figma node 419-6061). Harga, masa aktif, dan kuota
// selalu dari server (GET /membership/plans); di sini hanya nama tampilan dan kalimatnya.
import type { CheckoutPlan, PlanCode, ServerPlan } from "@/lib/membership";

export type PlanId = "rookie" | "contender" | "champion";
export type PaidPlanId = Exclude<PlanId, "rookie">;

export interface PlanCopy {
  id: PlanId;
  /** Kode paket di server. */
  code: PlanCode;
  /** Nilai yang dikirim ke POST /membership/checkout; paket gratis tidak dibeli. */
  checkout: CheckoutPlan | null;
  name: string;
  description: string;
  badge?: string;
}

export const PLAN_COPY: PlanCopy[] = [
  {
    id: "rookie",
    code: "FREE",
    checkout: null,
    name: "Rookie",
    description: "Untuk mulai mencari lomba dan tim.",
  },
  {
    id: "contender",
    code: "PRO",
    checkout: "CAPTAIN",
    name: "Contender",
    description: "Untuk yang ikut banyak lomba sekaligus.",
    badge: "Populer",
  },
  {
    id: "champion",
    code: "CHAMPION",
    checkout: "CHAMPION",
    name: "Champion",
    description: "Semua fitur Contender plus satu kupon Sesi Mentoring tiap pembelian.",
    badge: "Paling lengkap",
  },
];

/** Nominal kupon Champion, sama dengan CHAMPION_COUPON_AMOUNT di apps/api/src/services/membership.ts. */
export const CHAMPION_COUPON = { amount: 50_000, days: 30 };

export const planByCode = (code: string | undefined) => PLAN_COPY.find((p) => p.code === code);
export const findPaidPlan = (id: string | null) =>
  PLAN_COPY.find((p) => p.id === id && p.checkout !== null);

export const bookmarkText = (max: number | null) =>
  max === null ? "Bookmark tanpa batas" : `Bookmark sampai ${max} lomba`;
export const lobbyText = (max: number | null) =>
  max === null ? "Lobby aktif tanpa batas" : max === 1 ? "1 lobby aktif" : `Sampai ${max} lobby aktif`;

/** Daftar manfaat kartu paket, angka kuotanya dari server. */
export function planFeatures(copy: PlanCopy, plan: ServerPlan): string[] {
  const quota = [bookmarkText(plan.maxBookmarks), lobbyText(plan.maxActiveLobbies)];
  if (copy.id === "rookie") return ["Cari lomba dan seminar", ...quota];
  if (copy.id === "contender") {
    return ["Semua fitur Rookie", ...quota, `Berlaku ${plan.durationDays} hari per pembayaran`];
  }
  return [
    "Semua fitur Contender",
    `Kupon Sesi Mentoring ${formatRupiah(CHAMPION_COUPON.amount)}`,
    `Kupon berlaku ${CHAMPION_COUPON.days} hari setelah terbit`,
    `Berlaku ${plan.durationDays} hari per pembayaran`,
  ];
}

export const planPeriod = (plan: ServerPlan) =>
  plan.price === 0 ? "selamanya" : `/ ${plan.durationDays} hari`;

export const MENTOR_PRICES = [
  { name: "Mentor Buddy", price: 60_000 },
  { name: "Mentor Ace", price: 80_000 },
  { name: "Mentor Veteran", price: 110_000 },
];

export function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString("id-ID")}`;
}

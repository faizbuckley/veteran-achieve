// Data dummy halaman Paket & Membership (Figma node 419-6061).
// Belum ada endpoint, database, maupun payment gateway: ganti dengan GET /plans dan
// POST /checkout (docs/api.md) saat backend-nya sudah ada.

export type PlanId = "rookie" | "contender" | "champion";
export type PaidPlanId = Exclude<PlanId, "rookie">;

export interface Plan {
  id: PlanId;
  name: string;
  price: number;
  period: string;
  description: string;
  badge?: string;
  features: string[];
}

export interface PaidPlan extends Plan {
  id: PaidPlanId;
  orderTitle: string;
  orderRows: [label: string, value: string][];
  paymentNote: string;
}

const ROOKIE: Plan = {
  id: "rookie",
  name: "Rookie",
  price: 0,
  period: "selamanya",
  description: "Untuk mulai mencari lomba dan tim.",
  features: ["Cari lomba dan seminar", "Bookmark sampai 5 lomba", "1 lobby aktif"],
};

const CONTENDER: PaidPlan = {
  id: "contender",
  name: "Contender",
  price: 29_000,
  period: "/ bulan",
  description: "Untuk yang ikut banyak lomba sekaligus.",
  badge: "Populer",
  features: [
    "Semua fitur Rookie",
    "Bookmark tanpa batas",
    "Sampai 5 lobby aktif",
    "Badge Contender di profil",
    "Rekomendasi lobby & anggota",
  ],
  orderTitle: "Contender · bulanan",
  orderRows: [
    ["Periode pertama", "12 Des 2026 – 11 Jan 2027"],
    ["Bookmark", "Tanpa batas"],
    ["Lobby aktif", "Sampai 5"],
    ["Perpanjangan", "Perpanjang melalui checkout saat dibutuhkan."],
  ],
  paymentNote:
    "Kamu diarahkan ke halaman pembayaran Xendit. Paket aktif setelah konfirmasi pembayaran.",
};

const CHAMPION: PaidPlan = {
  id: "champion",
  name: "Champion",
  price: 75_000,
  period: "sekali beli",
  description: "Semua fitur Contender plus satu kupon Sesi Mentoring Rp50.000 tiap bulan.",
  badge: "Paling lengkap",
  features: [
    "Semua fitur Contender",
    "Kupon Sesi Mentoring Rp50.000",
    "Kupon berlaku 30 hari setelah terbit",
    "Badge Champion di profil",
  ],
  orderTitle: "Champion · sekali beli",
  orderRows: [
    ["Isi paket", "Semua fitur Contender + satu kupon Rp50.000 tiap bulan"],
    ["Periode pertama", "12 Des 2026 – 11 Jan 2027"],
    ["Kupon Sesi Mentoring", "Satu kupon berlaku 30 hari sejak pembelian berhasil."],
    [
      "Perpanjangan",
      "Diperpanjang otomatis tiap bulan. Pengingat dikirim H-3, bisa dibatalkan kapan saja.",
    ],
  ],
  paymentNote: "Status aktif setelah pembayaran terkonfirmasi.",
};

export const PLANS: Plan[] = [ROOKIE, CONTENDER, CHAMPION];

export function findPaidPlan(id: string | null): PaidPlan | undefined {
  return [CONTENDER, CHAMPION].find((plan) => plan.id === id);
}

export const CURRENT_PLAN_ID: PlanId = "rookie";

/** Pemakaian sengaja kosong: belum disambungkan ke bookmark maupun lobby asli. */
export const PLAN_USAGE = [
  { label: "Bookmark lomba", used: 0, limit: 5 },
  { label: "Lobby aktif", used: 0, limit: 1 },
];

/** Urutan nilai: Rookie, Contender, Champion. */
export const COMPARISON_ROWS: [benefit: string, rookie: string, contender: string, champion: string][] = [
  ["Harga", "Gratis", "Rp29.000/bulan", "Rp75.000 / 30 hari"],
  ["Bookmark", "5 lomba", "Tanpa batas", "Tanpa batas"],
  ["Lobby aktif", "1 lobby", "5 lobby", "5 lobby"],
  ["Badge profil", "—", "Badge Contender", "Badge Champion"],
  ["Rekomendasi lobby & anggota", "—", "Ya", "Ya"],
  ["Kupon mentoring", "—", "—", "1 × Rp50.000 · berlaku 30 hari"],
];

export const MENTOR_PRICES = [
  { name: "Mentor Buddy", price: 60_000 },
  { name: "Mentor Ace", price: 80_000 },
  { name: "Mentor Veteran", price: 110_000 },
];

export const VALLET = { balance: 30_000, maxPerOrder: 20_000 };

export interface PaymentMethod {
  id: "qris" | "va" | "ewallet";
  name: string;
  description: string;
  /** Biaya admin dummy. */
  fee: number;
  instruction: string;
}

export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: "qris",
    name: "QRIS",
    description: "Pindai dengan m-banking atau e-wallet apa pun.",
    fee: 0,
    instruction: "Pindai kode QRIS di halaman pembayaran.",
  },
  {
    id: "va",
    name: "Virtual Account",
    description: "Transfer bank lewat nomor rekening virtual.",
    fee: 4_000,
    instruction: "Transfer ke nomor Virtual Account di halaman pembayaran.",
  },
  {
    id: "ewallet",
    name: "E-wallet",
    description: "GoPay, OVO, DANA, atau ShopeePay.",
    fee: 1_500,
    instruction: "Setujui tagihan di aplikasi e-wallet kamu.",
  },
];

export function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString("id-ID")}`;
}

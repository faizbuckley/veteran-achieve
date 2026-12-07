/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Check,
  Compass,
  FileCheck2,
  GraduationCap,
  Mail,
  MessageSquare,
  Search,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { BrandLogo, Navbar } from "@/components/ui/navbar";

const PAIN_POINTS = [
  {
    stat: "6/7",
    title: "Info lomba tersebar dan sering telat",
    description:
      "Jadwal, syarat, dan tenggat sering tercecer di banyak grup sehingga pendaftaran terlewat sebelum sempat siap.",
  },
  {
    stat: "5/7",
    title: "Tim kurang peran",
    description:
      "Sulit menemukan rekan dengan skill pelengkap seperti UI/UX, riset, bisnis, atau pengembangan teknis.",
  },
  {
    stat: "7/7",
    title: "Tidak ada yang membimbing",
    description:
      "Ide sudah jalan, tapi butuh arahan mentor berpengalaman sebelum submit proposal atau pitching.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Cari lomba",
    description:
      "Temukan kompetisi relevan berdasarkan kategori, deadline terdekat, dan skema tim.",
    icon: Compass,
  },
  {
    step: "02",
    title: "Bentuk tim & cari lobby",
    description:
      "Gabung ke lobby terbuka atau buat lobby sendiri agar komposisi tim pas dengan kebutuhan lomba.",
    icon: Users,
  },
  {
    step: "03",
    title: "Mentoring lomba (opsional)",
    description:
      "Diskusikan deck, solusi, dan strategi lomba bersama mentor yang sesuai bidang kompetisi.",
    icon: GraduationCap,
  },
  {
    step: "04",
    title: "Lapor hasil",
    description:
      "Catat progres dan capaian lomba untuk rekam jejak prestasi kampusmu.",
    icon: FileCheck2,
  },
];

interface PricingPlan {
  id: "rookie" | "contender" | "veteran";
  name: string;
  price: string;
  period: string;
  subtitle: string;
  badge?: string;
  mascotSrc: string;
  mascotAlt: string;
  ctaLabel: string;
  ctaHref: string;
  features: string[];
}

const PRICING_PLANS: PricingPlan[] = [
  {
    id: "rookie",
    name: "Rookie",
    price: "Rp0",
    period: "selamanya",
    subtitle: "Untuk mulai mencari lomba dan tim.",
    mascotSrc: "/img/Melambai.png",
    mascotAlt: "Maskot Rookie",
    ctaLabel: "Mulai gratis",
    ctaHref: "/login",
    features: [
      "Cari lomba dan seminar",
      "Bookmark sampai 5 lomba",
      "1 lobby aktif",
    ],
  },
  {
    id: "contender",
    name: "Contender",
    price: "Rp29.000",
    period: "/bulan",
    subtitle: "Untuk yang ikut banyak lomba sekaligus.",
    badge: "Populer",
    mascotSrc: "/img/Jempol.png",
    mascotAlt: "Maskot Contender",
    ctaLabel: "Pilih Contender",
    ctaHref: "/membership",
    features: [
      "Semua fitur Rookie",
      "Bookmark tanpa batas",
      "Sampai 5 lobby aktif",
      "Badge Contender di profil",
      "Rekomendasi lobby & anggota",
    ],
  },
  {
    id: "veteran",
    name: "Veteran",
    price: "Rp75.000",
    period: "/bulan",
    subtitle:
      "Semua fitur Contender plus kupon Mentoring Lomba Rp50.000 tiap bulan.",
    badge: "Paling lengkap",
    mascotSrc: "/img/Juara.png",
    mascotAlt: "Maskot Veteran",
    ctaLabel: "Pilih Veteran",
    ctaHref: "/membership",
    features: [
      "Semua fitur Contender",
      "Kupon Sesi Mentoring Rp50.000",
      "Kupon berlaku 30 hari setelah terbit",
      "Badge Veteran di profil",
    ],
  },
];

/* Ilustrasi Watermark Card */

function RookieCardWatermark() {
  return (
    <svg
      viewBox="0 0 320 130"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-36 w-full text-[#8B1E3F]/[0.07]"
    >
      {/* Gedung Kampus Kiri */}
      <path
        d="M12 128V68L48 48L84 68V128M26 74V128M48 64V128M70 74V128M8 68L48 46L88 68M38 128V104H58V128"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Piala Tengah */}
      <path
        d="M142 74H174V90C174 99 167 106 158 106C149 106 142 99 142 90V74ZM142 78H134C134 86 138 90 142 90M174 78H182C182 86 178 90 174 90M158 106V118M146 118H170"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Mahasiswa Kanan */}
      <circle cx="268" cy="64" r="10" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M254 128V90C254 83 260 78 268 78C276 78 282 83 282 90V128M282 92L294 82"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ContenderCardWatermark() {
  return (
    <svg
      viewBox="0 0 320 150"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-40 w-full text-[#8B1E3F]/[0.08]"
    >
      {/* Anggota Tim 1 */}
      <circle cx="205" cy="68" r="13" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M182 148V105C182 94 192 86 205 86C218 86 228 94 228 105V148"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Anggota Tim 2 */}
      <circle cx="268" cy="58" r="14" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M242 148V98C242 86 253 77 268 77C283 77 294 86 294 98V148"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Garis Koneksi */}
      <path
        d="M135 110H168M145 96H162"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function VeteranCardWatermark() {
  return (
    <svg
      viewBox="0 0 320 170"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-44 w-full text-white/[0.09]"
    >
      {/* Piala Besar Tengah */}
      <path
        d="M126 52H194V86C194 105 179 120 160 120C141 120 126 105 126 86V52ZM126 62H108C108 80 116 90 126 90M194 62H212C212 80 204 90 194 90M160 120V146M136 146H184"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Bintang Dekorasi */}
      <path
        d="M84 42L87 49L94 52L87 55L84 62L81 55L74 52L81 49L84 42Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function CtaBannerWatermark() {
  return (
    <svg
      viewBox="0 0 420 140"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-40 w-full text-white/[0.08]"
    >
      {/* Gedung Kampus */}
      <path
        d="M120 138V72L168 46L216 72V138M138 78V138M168 64V138M198 78V138M114 72L168 44L222 72"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Podium Juara */}
      <path
        d="M242 138V114H268V98H296V120H322V138"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Mahasiswa */}
      <circle cx="352" cy="74" r="10" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M338 138V100C338 93 344 88 352 88C360 88 366 93 366 100V138"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* Ilustrasi Kartu Mentor */

function MentorCardIllustration() {
  return (
    <svg
      viewBox="0 0 320 155"
      fill="none"
      aria-hidden="true"
      className="mt-4 w-full select-none"
    >
      {/* Balon Chat Kiri */}
      <rect
        x="14"
        y="86"
        width="36"
        height="22"
        rx="6"
        fill="white"
        stroke="#8B1E3F"
        strokeWidth="1.4"
      />
      <path
        d="M24 108L20 115L31 108"
        fill="white"
        stroke="#8B1E3F"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="26" cy="97" r="1.6" fill="#8B1E3F" />
      <circle cx="32" cy="97" r="1.6" fill="#8B1E3F" />
      <circle cx="38" cy="97" r="1.6" fill="#8B1E3F" />

      {/* Ikon Buku Kiri Bawah */}
      <path
        d="M24 134H38V148H24V134ZM38 134H52V148H38V134Z"
        fill="white"
        stroke="#8B1E3F"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Balon Lampu / Ide Atas */}
      <rect
        x="198"
        y="4"
        width="38"
        height="22"
        rx="6"
        fill="white"
        stroke="#8B1E3F"
        strokeWidth="1.4"
      />
      <path
        d="M212 26L216 32L221 26"
        fill="white"
        stroke="#8B1E3F"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle
        cx="217"
        cy="13"
        r="3.5"
        fill="#FACC15"
        stroke="#8B1E3F"
        strokeWidth="1.2"
      />
      <path d="M214 19H220" stroke="#8B1E3F" strokeWidth="1.2" />

      {/* Papan Presentasi Grafik */}
      <rect
        x="82"
        y="46"
        width="84"
        height="58"
        rx="6"
        fill="white"
        stroke="#8B1E3F"
        strokeWidth="1.5"
      />
      {/* Kaki Papan */}
      <path
        d="M104 104L94 128M144 104L154 128M124 104V124"
        stroke="#8B1E3F"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Batang Grafik */}
      <rect
        x="98"
        y="80"
        width="10"
        height="16"
        rx="1.5"
        fill="#F472B6"
        stroke="#8B1E3F"
        strokeWidth="1.2"
      />
      <rect
        x="114"
        y="72"
        width="10"
        height="24"
        rx="1.5"
        fill="#FB7185"
        stroke="#8B1E3F"
        strokeWidth="1.2"
      />
      <rect
        x="130"
        y="62"
        width="10"
        height="34"
        rx="1.5"
        fill="#FACC15"
        stroke="#8B1E3F"
        strokeWidth="1.2"
      />
      {/* Garis Tren Naik */}
      <path
        d="M96 74L114 64L126 67L144 54M138 54H144V60"
        stroke="#8B1E3F"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Karakter 1: Mentor (Jas Marun + Kacamata) */}
      <circle
        cx="188"
        cy="98"
        r="11"
        fill="#FDE6D8"
        stroke="#4C0519"
        strokeWidth="1.4"
      />
      {/* Rambut & Kacamata Mentor */}
      <path
        d="M177 96C177 89 182 85 188 85C194 85 199 89 199 96"
        fill="#3F2E2E"
      />
      <circle cx="184" cy="98" r="2.5" stroke="#4C0519" strokeWidth="1.1" />
      <circle cx="192" cy="98" r="2.5" stroke="#4C0519" strokeWidth="1.1" />
      <path d="M186.5 98H189.5" stroke="#4C0519" strokeWidth="1.1" />
      {/* Badan & Tangan Menunjuk Papan */}
      <path
        d="M174 152V120C174 114 179 110 185 110H191C197 110 202 114 202 120V152"
        fill="#8B1E3F"
        stroke="#4C0519"
        strokeWidth="1.4"
      />
      <path
        d="M175 118L152 94"
        stroke="#8B1E3F"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M175 118L152 94"
        stroke="#4C0519"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle
        cx="151"
        cy="93"
        r="3"
        fill="#FDE6D8"
        stroke="#4C0519"
        strokeWidth="1.2"
      />

      {/* Karakter 2: Mahasiswa Tengah */}
      <circle
        cx="244"
        cy="102"
        r="10.5"
        fill="#FDE6D8"
        stroke="#4C0519"
        strokeWidth="1.4"
      />
      <path
        d="M233.5 100C233.5 93 238 89 244 89C250 89 254.5 93 254.5 100"
        fill="#3F2E2E"
      />
      <circle cx="241" cy="102" r="1.2" fill="#4C0519" />
      <circle cx="247" cy="102" r="1.2" fill="#4C0519" />
      <path
        d="M241 106Q244 108 247 106"
        stroke="#4C0519"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M231 152V122C231 116 236 113 242 113H246C252 113 257 116 257 122V152"
        fill="#FBCFE8"
        stroke="#4C0519"
        strokeWidth="1.4"
      />

      {/* Karakter 3: Mahasiswi Kanan */}
      <circle cx="286" cy="87" r="4.5" fill="#3F2E2E" />
      <circle
        cx="286"
        cy="99"
        r="10.5"
        fill="#FDE6D8"
        stroke="#4C0519"
        strokeWidth="1.4"
      />
      <path
        d="M275.5 97C275.5 90 280 86 286 86C292 86 296.5 90 296.5 97"
        fill="#3F2E2E"
      />
      <circle cx="283" cy="99" r="1.2" fill="#4C0519" />
      <circle cx="289" cy="99" r="1.2" fill="#4C0519" />
      <path
        d="M283 103Q286 105 289 103"
        stroke="#4C0519"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M273 152V120C273 114 278 111 284 111H288C294 111 299 114 299 120V152"
        fill="#9F1239"
        stroke="#4C0519"
        strokeWidth="1.4"
      />
    </svg>
  );
}

/* Main Page */

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 selection:bg-[#FCE7EC] selection:text-[#8B1E3F]">
      {/* Floating Navbar */}
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FFF8F9] via-[#FDF2F5] to-[#FCE4EA] pt-28 pb-16 sm:pt-32 sm:pb-24">
        {/* Garis Putus-putus & Tanda Plus Latar Hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* Garis Horizontal Putus-putus */}
          <div className="absolute inset-x-0 top-28 border-t border-dashed border-[#8B1E3F]/15" />
          <div className="absolute inset-x-0 top-[58%] border-t border-dashed border-[#8B1E3F]/15" />
          <div className="absolute inset-x-0 bottom-7 border-t border-dashed border-[#8B1E3F]/15" />

          {/* Tanda Plus (+) Dekorasi Grid */}
          <span className="absolute top-[106px] left-[8%] text-xs font-bold text-[#E11D48]/40">
            +
          </span>
          <span className="absolute top-[106px] left-[33%] text-xs font-bold text-[#E11D48]/40">
            +
          </span>
          <span className="absolute top-[106px] left-[66%] text-xs font-bold text-[#E11D48]/40">
            +
          </span>
          <span className="absolute top-[106px] right-[8%] text-xs font-bold text-[#E11D48]/40">
            +
          </span>

          <span className="absolute top-[calc(58%-9px)] left-[8%] text-xs font-bold text-[#E11D48]/40">
            +
          </span>
          <span className="absolute top-[calc(58%-9px)] left-[33%] text-xs font-bold text-[#E11D48]/40">
            +
          </span>
          <span className="absolute top-[calc(58%-9px)] right-[8%] text-xs font-bold text-[#E11D48]/40">
            +
          </span>

          <span className="absolute bottom-[19px] left-[8%] text-xs font-bold text-[#E11D48]/40">
            +
          </span>
          <span className="absolute bottom-[19px] left-[33%] text-xs font-bold text-[#E11D48]/40">
            +
          </span>
          <span className="absolute bottom-[19px] left-[66%] text-xs font-bold text-[#E11D48]/40">
            +
          </span>
          <span className="absolute bottom-[19px] right-[8%] text-xs font-bold text-[#E11D48]/40">
            +
          </span>
        </div>

        {/* Ilustrasi Grafis Kampus, Piala & Mahasiswa di Bawah Kanan */}
        <img
          src="/img/ilustrasi-kampus.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute right-[4%] bottom-4 z-0 hidden w-[56%] max-w-3xl object-contain opacity-95 md:block"
        />

        <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
          {/* Kolom Kiri */}
          <div className="space-y-5 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-200/80 bg-white/95 px-3.5 py-1.5 text-[11px] font-medium text-slate-700 shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-[#E11D48]" />
              <span>Khusus mahasiswa UPN &ldquo;Veteran&rdquo; Jakarta</span>
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.06] tracking-tight text-slate-900 sm:text-5xl lg:text-[56px]">
              Discover.
              <br />
              Team up.
              <br />
              <span className="bg-gradient-to-r from-[#E11D48] to-[#FB7185] bg-clip-text text-transparent">
                Achieve.
              </span>
            </h1>

            <p className="max-w-md text-sm leading-relaxed text-slate-600">
              Temukan lomba yang sesuai, bentuk tim yang saling melengkapi, dan
              dapatkan bimbingan mentor berpengalaman sampai siap berlomba.
            </p>

            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-full bg-[#8B1E3F] px-6 py-3 text-xs font-bold text-white shadow-[0_10px_24px_rgba(139,30,63,0.22)] transition hover:bg-[#731733]"
                >
                  <span>Masuk dengan akun kampus</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                </Link>
              </div>
              <p className="text-[11px] text-slate-500">
                Login lewat Google dengan email @mahasiswa.upnvj.ac.id
              </p>
            </div>
          </div>

          {/* Visual Kanan Hero */}
          <div className="relative flex items-center justify-center lg:col-span-6">
            {/* Lingkaran Orbit Putus-putus Luar */}
            <div className="relative flex h-80 w-80 items-center justify-center rounded-full border border-dashed border-[#8B1E3F]/15 sm:h-[370px] sm:w-[370px]">
              {/* Lingkaran Gradien Peach-Rose */}
              <div className="relative flex h-68 w-68 items-center justify-center rounded-full bg-gradient-to-tr from-[#F7B5C2]/80 via-[#FAD1CD]/85 to-[#FCE5CE]/90 p-6 sm:h-80 sm:w-80">
                {/* Bintang Kuning Kecil */}
                <Sparkles className="absolute top-7 left-14 h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <Sparkles className="absolute bottom-14 left-8 h-3.5 w-3.5 fill-amber-400 text-amber-400" />

                {/* Kartu Putih Logo VAchieve */}
                <div className="flex w-full max-w-[270px] items-center justify-center rounded-2xl border border-white/95 bg-white px-7 py-7 shadow-[0_22px_50px_rgba(139,30,63,0.12)]">
                  <img
                    src="/img/logo-vachive.png"
                    alt="VAchieve"
                    className="h-11 w-auto object-contain"
                  />
                </div>
              </div>

              {/* Floating Pill 1: Discover */}
              <span className="absolute top-20 -left-3 -rotate-3 inline-flex items-center gap-2 rounded-2xl border border-rose-100 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-[0_10px_25px_rgba(0,0,0,0.06)]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8B1E3F] text-white">
                  <Search className="h-3 w-3" strokeWidth={2.4} />
                </span>
                <span>Discover</span>
              </span>

              {/* Floating Pill 2: Team up */}
              <span className="absolute top-9 right-2 rotate-3 inline-flex items-center gap-2 rounded-2xl border border-rose-100 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-[0_10px_25px_rgba(0,0,0,0.06)]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8B1E3F] text-white">
                  <Users className="h-3 w-3" strokeWidth={2.4} />
                </span>
                <span>Team up</span>
              </span>

              {/* Floating Pill 3: Achieve */}
              <span className="absolute bottom-6 right-1 -rotate-2 inline-flex items-center gap-2 rounded-2xl border border-rose-100 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-[0_10px_25px_rgba(0,0,0,0.06)]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8B1E3F] text-white">
                  <Award className="h-3 w-3" strokeWidth={2.4} />
                </span>
                <span>Achieve</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Masalah / Pain Points Section */}
      <section id="tentang" className="scroll-mt-24 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-[11px] font-semibold tracking-wider text-[#991B22] uppercase">
              Kenapa sering tertunda
            </p>
            <h2 className="text-2xl font-extrabold leading-snug tracking-tight text-slate-900 sm:text-3xl">
              Banyak mahasiswa sebenarnya mau ikut lomba. Yang bikin batal justru
              hal-hal kecil.
            </h2>
            <p className="text-xs leading-relaxed text-slate-500 sm:text-sm">
              Niat ikut kompetisi sering mentok bukan karena kurang mampu, tapi
              karena persiapan awalnya terasa terpecah-pecah.
            </p>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-5 md:grid-cols-3">
            {PAIN_POINTS.map((item) => (
              <article
                key={item.title}
                className="rounded-2xl border border-slate-200/85 bg-white p-6 shadow-2xs transition hover:border-rose-200"
              >
                <p className="text-3xl font-extrabold tracking-tight text-[#991B22]">
                  {item.stat}
                </p>
                <h3 className="mt-3 text-sm font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">
                  {item.description}
                </p>
              </article>
            ))}
          </div>

          <p className="mt-6 text-[11px] text-slate-400">
            *Berdasarkan survei kecil terhadap mahasiswa aktif yang berminat
            mengikuti kompetisi tingkat nasional.
          </p>
        </div>
      </section>

      {/* Cara Kerja Section */}
      <section
        id="cara-kerja"
        className="scroll-mt-24 bg-gradient-to-b from-[#FDF4F6] to-[#FCECEE]/75 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <p className="text-[11px] font-semibold tracking-wider text-[#991B22] uppercase">
                Cara Kerja
              </p>
              <h2 className="text-2xl font-extrabold leading-snug tracking-tight text-slate-900 sm:text-3xl">
                Dari cari lomba sampai lapor hasil, dalam satu alur.
              </h2>
            </div>

            <div className="hidden shrink-0 sm:block">
              <img
                src="/img/wah.png"
                alt="Maskot Medali VAchieve"
                className="h-20 w-20 object-contain drop-shadow-sm"
              />
            </div>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => {
              const IconComp = item.icon;
              return (
                <article
                  key={item.step}
                  className="rounded-2xl border border-rose-100 bg-white p-5 shadow-2xs transition hover:border-rose-200"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-[#991B22]">
                      <IconComp className="h-4 w-4" strokeWidth={2} />
                    </div>
                    <span className="text-xs font-bold text-slate-300">
                      {item.step}
                    </span>
                  </div>

                  <h3 className="mt-4 text-sm font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Paket / Pricing Section */}
      <section id="paket" className="scroll-mt-24 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-xl space-y-2 text-center">
            <p className="text-[11px] font-semibold tracking-wider text-[#991B22] uppercase">
              Paket
            </p>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Mulai gratis. Tambah saat timmu butuh.
            </h2>
            <p className="text-xs leading-relaxed text-slate-500 sm:text-sm">
              Semua paket sudah bisa dipakai mencari lomba. Upgrade ke
              Contender atau Veteran kalau timmu sering ikut lomba atau butuh
              kupon mentoring.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {PRICING_PLANS.map((plan) => {
              const isVeteran = plan.id === "veteran";
              const isContender = plan.id === "contender";

              return (
                <article
                  key={plan.id}
                  className={
                    isVeteran
                      ? "relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#7D151B] bg-gradient-to-br from-[#A61B38] via-[#88132B] to-[#5E0A1B] p-6 text-white shadow-[0_16px_36px_rgba(139,30,63,0.22)]"
                      : isContender
                        ? "relative flex flex-col justify-between overflow-hidden rounded-2xl border border-rose-200/90 bg-gradient-to-b from-[#FAD0C9] via-[#F9C6C9] to-[#F7B9C4] p-6 text-slate-900 shadow-2xs"
                        : "relative flex flex-col justify-between overflow-hidden rounded-2xl border border-rose-100 bg-gradient-to-b from-white via-[#FFF7F9] to-[#FDECEF] p-6 text-slate-900 shadow-2xs"
                  }
                >
                  {/* Watermark Ilustrasi Latar Belakang Card */}
                  {plan.id === "rookie" && <RookieCardWatermark />}
                  {plan.id === "contender" && <ContenderCardWatermark />}
                  {plan.id === "veteran" && <VeteranCardWatermark />}

                  <div className="relative z-10">
                    {/* Header: Nama + Badge di kiri, Maskot di kanan */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <h3
                          className={
                            isVeteran
                              ? "text-sm font-bold text-white"
                              : "text-sm font-bold text-slate-900"
                          }
                        >
                          {plan.name}
                        </h3>

                        {plan.badge && (
                          <span
                            className={
                              isVeteran
                                ? "rounded-full bg-[#FCD34D] px-2.5 py-0.5 text-[10px] font-bold text-[#451A03]"
                                : "rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-[#991B22] shadow-2xs"
                            }
                          >
                            {plan.badge}
                          </span>
                        )}
                      </div>

                      <img
                        src={plan.mascotSrc}
                        alt={plan.mascotAlt}
                        className="h-14 w-14 shrink-0 object-contain"
                      />
                    </div>

                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span
                        className={
                          isVeteran
                            ? "text-3xl font-extrabold tracking-tight text-white"
                            : "text-3xl font-extrabold tracking-tight text-slate-900"
                        }
                      >
                        {plan.price}
                      </span>
                      <span
                        className={
                          isVeteran
                            ? "text-xs text-rose-100/85"
                            : "text-xs text-slate-600"
                        }
                      >
                        {plan.period}
                      </span>
                    </div>

                    <p
                      className={
                        isVeteran
                          ? "mt-2 text-xs leading-relaxed text-rose-100/90"
                          : "mt-2 text-xs leading-relaxed text-slate-700"
                      }
                    >
                      {plan.subtitle}
                    </p>

                    <ul className="mt-5 space-y-2.5 pt-2 text-xs">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check
                            className={
                              isVeteran
                                ? "mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FCD34D]"
                                : "mt-0.5 h-3.5 w-3.5 shrink-0 text-[#991B22]"
                            }
                            strokeWidth={2.4}
                          />
                          <span
                            className={
                              isVeteran ? "text-rose-50" : "text-slate-800"
                            }
                          >
                            {feat}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="relative z-10 mt-7 pt-2">
                    <Link
                      href={plan.ctaHref}
                      className={
                        isVeteran
                          ? "flex w-full items-center justify-center rounded-full bg-white px-4 py-2.5 text-xs font-bold text-[#8B1E3F] shadow-xs transition hover:bg-rose-50"
                          : isContender
                            ? "flex w-full items-center justify-center rounded-full bg-[#8B1E3F] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#731733]"
                            : "flex w-full items-center justify-center rounded-full border border-[#8B1E3F]/50 bg-white/90 px-4 py-2.5 text-xs font-bold text-[#8B1E3F] transition hover:bg-[#8B1E3F] hover:text-white"
                      }
                    >
                      {plan.ctaLabel}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="mt-6 text-center text-[11px] text-slate-500">
            Sesi Mentoring (opsional, sekali bayar per pembeli, 2 sesi): Mentor
            Buddy Rp50.000, Ace Rp75.000, dan Veteran Rp110.000–120.000.
          </p>
        </div>
      </section>

      {/* Split CTA + Footer */}
      <section
        id="jadi-mentor"
        className="scroll-mt-24 bg-gradient-to-b from-white via-[#FDF4F6] to-[#FCE4E9] pt-6 pb-12"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* CTA Kiri (Merah Marun + Daftar dengan Google + Maskot Melambai) */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#A61B38] via-[#88132B] to-[#5E0A1B] p-7 text-white shadow-[0_14px_32px_rgba(139,30,63,0.22)] sm:p-8 lg:col-span-7">
              <CtaBannerWatermark />

              <div className="relative z-10 max-w-md space-y-3.5">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium text-rose-100">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                  <span>Untuk mahasiswa UPNVJ</span>
                </span>

                <h2 className="text-2xl font-extrabold leading-snug tracking-tight sm:text-3xl">
                  Lomba berikutnya, kamu ikut.
                  <br />
                  Ayo Achieve sekarang.
                </h2>

                <p className="text-xs leading-relaxed text-rose-100/90 sm:text-sm">
                  Masuk sekali pakai akun Google kampus, akunmu langsung jadi.
                  Tidak perlu isi formulir pendaftaran.
                </p>

                <div className="space-y-2.5 pt-2">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2.5 rounded-full bg-white px-6 py-3 text-xs font-bold text-slate-800 shadow-sm transition hover:bg-rose-50"
                  >
                    {/* Ikon Google */}
                    <svg className="h-4 w-4" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>Daftar dengan Google</span>
                  </Link>
                  <p className="text-[11px] text-rose-200/80">
                    Khusus email @mahasiswa.upnvj.ac.id
                  </p>
                </div>
              </div>

              {/* Maskot Medali Melambai di Kanan Bawah */}
              <img
                src="/img/Melambai.png"
                alt="Maskot VAchieve Melambai"
                className="pointer-events-none absolute right-5 bottom-0 hidden h-32 w-32 object-contain sm:block"
              />
            </div>

            {/* CTA Kanan (Apply as Mentor sesuai desain) */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-rose-200/80 bg-gradient-to-b from-white via-[#FFF7F9] to-[#FDECEF] p-7 pb-0 shadow-2xs sm:p-8 sm:pb-0 lg:col-span-5">
              {/* Ikon Bintang Kuning di Pojok Kanan Atas */}
              <Star
                className="absolute top-6 right-6 h-4 w-4 fill-amber-300 text-amber-500"
                strokeWidth={1.6}
              />

              <div className="space-y-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-rose-100/80 px-3 py-1 text-[11px] font-medium text-[#8B1E3F]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#8B1E3F]" />
                  <span>Untuk mahasiswa &amp; praktisi</span>
                </span>

                <h3 className="text-xl font-extrabold leading-snug text-slate-900">
                  Pernah juara?
                  <br />
                  <span className="text-[#8B1E3F]">Bimbing tim lain.</span>
                </h3>

                <p className="text-xs leading-relaxed text-slate-600">
                  Isi formulir tanpa login. Setelah disetujui, admin menentukan
                  tier-mu (Buddy, Ace, atau Veteran) dari pengalaman dan
                  prestasi, lalu kamu memilih lomba yang mau kamu bimbing.
                </p>

                <div className="pt-1">
                  <Link
                    href="/cari-mentor"
                    className="inline-flex items-center gap-2 rounded-full border border-[#8B1E3F]/50 bg-white px-5 py-2.5 text-xs font-bold text-[#8B1E3F] shadow-2xs transition hover:bg-[#8B1E3F] hover:text-white"
                  >
                    <span>Apply as mentor</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* Ilustrasi Vektor Mentor & Mahasiswa di Bawah */}
              <MentorCardIllustration />
            </div>
          </div>

          {/* Footer */}
          <footer className="mt-14 border-t border-rose-200/70 pt-8">
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-12">
              <div className="space-y-2.5 sm:col-span-6">
                <BrandLogo />
                <p className="max-w-xs text-xs leading-relaxed text-slate-500">
                  Wadah eksplorasi kompetisi, pembentukan lobby tim, dan
                  mentoring mahasiswa untuk meraih prestasi bersama.
                </p>
              </div>

              <div className="space-y-2 sm:col-span-3">
                <p className="text-xs font-bold text-slate-900">Menu</p>
                <ul className="space-y-1.5 text-xs text-slate-500">
                  <li>
                    <a href="#tentang" className="hover:text-[#991B22]">
                      Tentang
                    </a>
                  </li>
                  <li>
                    <a href="#cara-kerja" className="hover:text-[#991B22]">
                      Cara Kerja
                    </a>
                  </li>
                  <li>
                    <a href="#paket" className="hover:text-[#991B22]">
                      Paket
                    </a>
                  </li>
                  <li>
                    <Link href="/cari-mentor" className="hover:text-[#991B22]">
                      Jadi Mentor
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2 sm:col-span-3">
                <p className="text-xs font-bold text-slate-900">Kontak</p>
                <ul className="space-y-1.5 text-xs text-slate-500">
                  <li className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-[#991B22]" />
                    <span>halo@veteranachieve.id</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5 text-[#991B22]" />
                    <span>@veteranachieve</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-rose-200/60 pt-5 text-[11px] text-slate-500 sm:flex-row">
              <div className="flex items-center gap-3">
                <img
                  src="/img/logo-upnvj-wordmark.png"
                  alt="UPN Veteran Jakarta - Kampus Bela Negara"
                  className="h-6 w-auto object-contain"
                />
                <span>·</span>
                <span>© 2026 Veteran Achieve</span>
              </div>

              <Link
                href="/privacy"
                className="text-slate-500 transition hover:text-[#991B22]"
              >
                Kebijakan Privasi
              </Link>
            </div>
          </footer>
        </div>
      </section>
    </div>
  );
}
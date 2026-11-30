/* eslint-disable @next/next/no-img-element */
"use client";

import React from "react";
import {
  ArrowRight,
  CalendarX2,
  UserX,
  HelpCircle,
  Search,
  Users,
  GraduationCap,
  Flag,
  Check,
  Mail,
  Trophy,
} from "lucide-react";

function BrandLogo() {
  return (
    <a href="#" className="flex items-center gap-2.5 group">
      <img
        src="/img/logo-vachive.png"
        alt="Logo Veteran Achieve"
        className="h-8 w-auto object-contain"
      />
    </a>
  );
}

function InstagramIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1C1917] selection:bg-[#FCE7EC] selection:text-[#8B1E3F]">
      {/* Hero n Nav */}
      <div className="relative bg-gradient-to-b from-[#FFF6F8] via-[#FDF0F3] to-[#FCE9EE] pt-6 pb-20 md:pb-28 overflow-hidden">
        {/* Floating Pill Navbar */}
        <header className="fixed top-5 inset-x-0 z-50 mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between rounded-2xl border border-[#F2DCE2] bg-white/95 px-6 shadow-[0_2px_16px_rgba(139,30,63,0.04)] backdrop-blur">
            <BrandLogo />

            <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#44403C]">
              <a
                href="#tentang"
                className="hover:text-[#8B1E3F] transition-colors"
              >
                Tentang
              </a>
              <a
                href="#cara-kerja"
                className="hover:text-[#8B1E3F] transition-colors"
              >
                Cara Kerja
              </a>
              <a
                href="#paket"
                className="hover:text-[#8B1E3F] transition-colors"
              >
                Paket
              </a>
              <a
                href="#jadi-mentor"
                className="hover:text-[#8B1E3F] transition-colors"
              >
                Jadi Mentor
              </a>
            </nav>

            <a
              href="/login"
              className="rounded-full bg-[#8B1E3F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#731733] transition-colors"
            >
              Masuk
            </a>
          </div>
        </header>

        {/* Hero Main Content */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-14 md:pt-20 relative z-10">

          <span className="hidden lg:block absolute top-10 left-4 text-[#D8A7B4] select-none"> + </span>
          <span className="hidden lg:block absolute top-10 left-[32%] text-[#D8A7B4] select-none"> + </span>
          <span className="hidden lg:block absolute top-10 right-[32%] text-[#D8A7B4] select-none"> + </span>
          <span className="hidden lg:block absolute top-10 right-4 text-[#D8A7B4] select-none"> + </span>
          <span className="hidden lg:block absolute -bottom-10 left-4 text-[#D8A7B4] select-none"> + </span>
          <span className="hidden lg:block absolute -bottom-10 left-[32%] text-[#D8A7B4] select-none"> + </span>
          <span className="hidden lg:block absolute -bottom-10 right-[32%] text-[#D8A7B4] select-none"> + </span>
          <span className="hidden lg:block absolute -bottom-10 right-4 text-[#D8A7B4] select-none"> + </span>

          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Kolom Kiri */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#F0D5DC] bg-white px-3.5 py-1.5 text-xs font-medium text-[#44403C] shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-[#E65C7B]" />
                Khusus mahasiswa UPN &ldquo;Veteran&rdquo; Jakarta
              </div>

              <h1 className="text-5xl sm:text-6xl lg:text-[64px] font-extrabold tracking-tight leading-[1.06] text-[#1C1917]">
                Discover.
                <br />
                Team up.
                <br />
                <span className="text-[#E65C7B]">Achieve.</span>
              </h1>

              <p className="max-w-lg text-base sm:text-[17px] leading-relaxed text-[#57534E]">
                Temukan lomba yang sesuai, bentuk tim yang saling melengkapi, dan
                dapat bimbingan mentor berpengalaman sampai siap berlomba.
              </p>

              <div className="pt-1 space-y-2.5">
                <a
                  href="/login"
                  className="inline-flex items-center gap-2.5 rounded-full bg-[#8B1E3F] px-7 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#731733] transition-all"
                >
                  Masuk dengan akun kampus
                  <ArrowRight className="h-4 w-4" />
                </a>
                <p className="text-xs text-[#78716C]">
                  Login lewat Google dengan email{" "}
                  <span className="font-medium text-[#57534E]">
                    @mahasiswa.upnvj.ac.id
                  </span>
                </p>
              </div>
            </div>

            {/* Kolom Kanan */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <div className="relative flex h-[320px] w-[320px] sm:h-[400px] sm:w-[400px] items-center justify-center">
                {/* Outer Dashed Ring */}
                <div className="absolute inset-0 rounded-full border border-dashed border-[#E7C2CC]" />

                {/* Inner Soft Peach-Pink Gradient Circle */}
                <div className="relative flex h-[250px] w-[250px] sm:h-[316px] sm:w-[316px] items-center justify-center rounded-full bg-gradient-to-br from-[#FDE7DC] via-[#FCE1E6] to-[#F7CAD6] shadow-inner">
                  {/* Dekorasi Sparkle Kecil */}
                  <svg
                    className="absolute bottom-11 left-10 h-4 w-4 text-[#F3B84E]"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2L12 1Z" />
                  </svg>
                  <svg
                    className="absolute right-8 top-1/2 h-3 w-3 text-[#F3B84E]"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2L12 1Z" />
                  </svg>

                  {/* Center White App Icon Card */}
                  <div className="flex h-36 w-36 sm:h-44 sm:w-44 items-center justify-center rounded-[32px] bg-white shadow-[0_20px_50px_rgba(139,30,63,0.12)]">
                    <img
                      src="/img/logo-vachive2.png"
                      alt="Logo Veteran Achieve"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>

                {/* Floating Pill 1: Discover (Kiri Atas) */}
                <div className="absolute left-0 sm:left-2 top-10 sm:top-12 -rotate-6 flex items-center gap-2.5 rounded-full border border-[#F3DCE2] bg-white py-2 pl-2.5 pr-4 shadow-[0_8px_24px_rgba(139,30,63,0.08)]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#8B1E3F] text-white">
                    <Search className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#1C1917]">
                    Discover
                  </span>
                </div>

                {/* Floating Pill 2: Team up (Kanan Atas) */}
                <div className="absolute right-0 sm:right-2 top-7 sm:top-9 rotate-6 flex items-center gap-2.5 rounded-full border border-[#F3DCE2] bg-white py-2 pl-2.5 pr-4 shadow-[0_8px_24px_rgba(139,30,63,0.08)]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#8B1E3F] text-white">
                    <Users className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#1C1917]">
                    Team up
                  </span>
                </div>

                {/* Floating Pill 3: Achieve (Kanan Bawah) */}
                <div className="absolute right-3 sm:right-6 bottom-8 sm:bottom-10 -rotate-3 flex items-center gap-2.5 rounded-full border border-[#F3DCE2] bg-white py-2 pl-2.5 pr-4 shadow-[0_8px_24px_rgba(139,30,63,0.08)]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#8B1E3F] text-white">
                    <Trophy className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#1C1917]">
                    Achieve
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Subtle Line-Art Background Illustration (Gedung Kampus, Podium & Mahasiswa) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center opacity-35"
        >
          <svg
            width="920"
            height="140"
            viewBox="0 0 920 140"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full max-w-4xl text-[#D6B4BE]"
          >
            {/* Tiang Bendera & Gedung Kampus */}
            <path
              d="M40 138V52M40 54H72L66 63L72 72H40"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M115 138V68H255V138M105 68L185 30L265 68H105Z"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <rect
              x="135"
              y="84"
              width="20"
              height="22"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <rect
              x="175"
              y="84"
              width="20"
              height="54"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <rect
              x="215"
              y="84"
              width="20"
              height="22"
              stroke="currentColor"
              strokeWidth="1.5"
            />

            {/* Podium Juara & Piala */}
            <rect
              x="420"
              y="106"
              width="38"
              height="32"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <rect
              x="458"
              y="92"
              width="44"
              height="46"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <rect
              x="502"
              y="114"
              width="38"
              height="24"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M470 62H490V72C490 77.5 485.5 82 480 82C474.5 82 470 77.5 470 72V62ZM480 82V92M473 92H487"
              stroke="currentColor"
              strokeWidth="1.5"
            />

            {/* Siluet Garis 3 Mahasiswa */}
            <circle
              cx="645"
              cy="64"
              r="10"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M630 138L635 84H655L660 138"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <circle
              cx="695"
              cy="60"
              r="10"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M680 138L685 80H705L710 138"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <circle
              cx="745"
              cy="66"
              r="10"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M730 138L735 86H755L760 138"
              stroke="currentColor"
              strokeWidth="1.5"
            />

            {/* Garis Lantai */}
            <line
              x1="0"
              y1="138"
              x2="920"
              y2="138"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </svg>
        </div>
      </div>

      {/* About */}
      <section id="tentang" className="bg-white py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#8B1E3F]">
              KENAPA VETERAN ACHIEVE
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1C1917] leading-tight">
              Tiga hal yang sering bikin mahasiswa batal ikut lomba.
            </h2>
            <p className="mt-4 text-base text-[#57534E] leading-relaxed">
              Kami bertanya langsung ke mahasiswa UPNVJ. Jawabannya mirip: info
              telat, tim kurang orang, dan bingung minta bimbingan ke siapa.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {/* Card 1 */}
            <div className="rounded-3xl border border-[#F1E6E9] bg-white p-7 sm:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
              <div className="flex items-start justify-between">
                <span className="text-4xl sm:text-[42px] font-extrabold tracking-tight text-[#D9385A]">
                  6/7
                </span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF0F3] text-[#8B1E3F]">
                  <CalendarX2 className="h-5 w-5" />
                </div>
              </div>
              <h3 className="mt-6 text-lg font-bold text-[#1C1917]">
                Info lomba tersebar dan sering telat
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">
                Pengumuman ada di Instagram, grup WhatsApp, dan web
                penyelenggara. Banyak yang baru tahu setelah pendaftaran tutup.
              </p>
            </div>

            {/* Card 2 */}
            <div className="rounded-3xl border border-[#F1E6E9] bg-white p-7 sm:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
              <div className="flex items-start justify-between">
                <span className="text-4xl sm:text-[42px] font-extrabold tracking-tight text-[#D9385A]">
                  5/7
                </span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF0F3] text-[#8B1E3F]">
                  <UserX className="h-5 w-5" />
                </div>
              </div>
              <h3 className="mt-6 text-lg font-bold text-[#1C1917]">
                Tim kurang peran
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">
                Lomba butuh pemrogram, desainer, dan analis bisnis sekaligus.
                Kalau satu peran kosong, satu tim bisa batal ikut.
              </p>
            </div>

            {/* Card 3 */}
            <div className="rounded-3xl border border-[#F1E6E9] bg-white p-7 sm:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
              <div className="flex items-start justify-between">
                <span className="text-4xl sm:text-[42px] font-extrabold tracking-tight text-[#D9385A]">
                  7/7
                </span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF0F3] text-[#8B1E3F]">
                  <HelpCircle className="h-5 w-5" />
                </div>
              </div>
              <h3 className="mt-6 text-lg font-bold text-[#1C1917]">
                Tidak punya pembimbing
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">
                Peserta pemula bingung menyusun ide, proposal, dan pitch deck,
                dan tidak tahu harus bertanya ke siapa.
              </p>
            </div>
          </div>

          <p className="mt-8 text-xs text-[#78716C]">
            Angka dari survei pendahuluan Tim Veteran Achieve (7 responden
            mahasiswa UPNVJ, November 2026).
          </p>
        </div>
      </section>

      {/* Cara Kerja */}
      <section id="cara-kerja" className="bg-[#FDF2F5] py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs font-bold uppercase tracking-widest text-[#8B1E3F]">
                CARA KERJA
              </p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1C1917] leading-tight">
                Dari cari lomba sampai lapor hasil, dalam satu alur.
              </h2>
            </div>

            {/* Maskot Teropong */}
            <div className="hidden md:block w-36 h-32 -mb-6 shrink-0">
              <img
                src="/img/mascot-spyglass.png"
                alt="Maskot Meneropong Lomba"
                className="h-full w-full object-contain object-bottom"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: "01",
                icon: Search,
                title: "Cari lomba",
                desc: "Saring lomba berdasarkan kategori, tingkat, tenggat, dan biaya, lalu simpan yang kamu incar.",
              },
              {
                num: "02",
                icon: Users,
                title: "Bentuk tim lewat lobby",
                desc: "Buka lobby untuk satu lomba, rekrut peran yang kurang, lalu semua anggota menekan Siap.",
              },
              {
                num: "03",
                icon: GraduationCap,
                title: "Beli Paket Mentor",
                desc: "Setelah tim terkunci, host membeli paket untuk dua sesi: tahap ide dan review sebelum submit.",
              },
              {
                num: "04",
                icon: Flag,
                title: "Lapor hasil",
                desc: "Setelah pengumuman, laporkan hasil lomba timmu supaya prestasimu tercatat.",
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="rounded-3xl border border-[#F5DCE3] bg-white p-6 sm:p-7 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#8B1E3F] text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-lg font-bold text-[#F2B8C6]">
                        {step.num}
                      </span>
                    </div>
                    <h3 className="mt-6 text-base font-bold text-[#1C1917]">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Paket */}
      <section id="paket" className="bg-white py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-[#8B1E3F]">
              PAKET
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1C1917]">
              Mulai gratis. Tambah saat timmu butuh.
            </h2>
            <p className="mt-4 text-base text-[#57534E] leading-relaxed">
              Paket Pro melonggarkan batas bookmark dan lobby. Paket Mentor
              dibeli terpisah untuk satu lomba, setelah tim kamu terkunci.
            </p>
          </div>

          <div className="mt-14 grid gap-6 lg:grid-cols-3 items-stretch">
            {/* Paket Free */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#EFE6E8] bg-white p-8">
              <div>
                <h3 className="text-base font-bold text-[#1C1917]">Free</h3>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-4xl font-extrabold tracking-tight text-[#1C1917]">
                    Rp0
                  </span>
                  <span className="text-xs text-[#78716C]">selamanya</span>
                </div>
                <p className="mt-3 text-xs text-[#57534E]">
                  Untuk mulai mencari lomba dan tim.
                </p>

                <ul className="mt-6 space-y-3.5 text-sm text-[#44403C]">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#8B1E3F] shrink-0" />
                    Cari lomba dan seminar
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#8B1E3F] shrink-0" />
                    Bookmark sampai 5 lomba
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#8B1E3F] shrink-0" />
                    1 lobby aktif
                  </li>
                </ul>
              </div>

              <a
                href="/login"
                className="mt-8 block w-full rounded-full border border-[#8B1E3F] py-3 text-center text-sm font-semibold text-[#8B1E3F] hover:bg-[#FDF2F5] transition-colors"
              >
                Mulai gratis
              </a>
            </div>

            {/* Paket Pro */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#EFE6E8] bg-white p-8">
              <div>
                <h3 className="text-base font-bold text-[#1C1917]">Pro</h3>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-4xl font-extrabold tracking-tight text-[#1C1917]">
                    Rp29.000
                  </span>
                  <span className="text-xs text-[#78716C]">/ bulan</span>
                </div>
                <p className="mt-3 text-xs text-[#57534E]">
                  Untuk yang ikut banyak lomba sekaligus.
                </p>

                <ul className="mt-6 space-y-3.5 text-sm text-[#44403C]">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#8B1E3F] shrink-0" />
                    Semua fitur Free
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#8B1E3F] shrink-0" />
                    Bookmark tanpa batas
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#8B1E3F] shrink-0" />
                    Sampai 5 lobby aktif
                  </li>
                </ul>
              </div>

              <a
                href="/login"
                className="mt-8 block w-full rounded-full bg-[#8B1E3F] py-3 text-center text-sm font-semibold text-white hover:bg-[#731733] transition-colors"
              >
                Pilih Pro
              </a>
            </div>

            {/* Paket Mentor */}
            <div className="flex flex-col justify-between rounded-3xl border-2 border-[#8B1E3F] bg-[#FDF6EE] p-8">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#1C1917]">
                    Paket Mentor
                  </h3>
                  <span className="rounded-full bg-[#8B1E3F] px-3 py-1 text-[11px] font-semibold text-white">
                    Per lomba
                  </span>
                </div>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-4xl font-extrabold tracking-tight text-[#1C1917]">
                    Rp75.000
                  </span>
                  <span className="text-xs text-[#78716C]">/ tim / lomba</span>
                </div>
                <p className="mt-3 text-xs text-[#57534E]">
                  Dibeli host setelah lobby terkunci.
                </p>

                <ul className="mt-6 space-y-3.5 text-sm text-[#44403C]">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#8B1E3F] shrink-0" />
                    Sesi tahap ide
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#8B1E3F] shrink-0" />
                    Sesi review sebelum submit
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#8B1E3F] shrink-0" />
                    Mentor terverifikasi untuk lomba itu
                  </li>
                </ul>
              </div>

              <a
                href="/login"
                className="mt-8 block w-full rounded-full bg-[#8B1E3F] py-3 text-center text-sm font-semibold text-white hover:bg-[#731733] transition-colors"
              >
                Masuk untuk beli
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Buat section jadi mentor */}
      <section id="jadi-mentor" className="bg-white py-6">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-[32px] bg-[#490D1B] px-8 py-12 sm:px-14 sm:py-16 text-white">
            <div className="relative z-10 max-w-xl">
              <p className="text-xs font-bold uppercase tracking-widest text-[#E5A9B8]">
                UNTUK MAHASISWA DAN PRAKTISI
              </p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                Pernah juara? Bantu tim lain sampai siap berlomba.
              </h2>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#F3D8DF]">
                Isi formulir mentor tanpa perlu login. Admin meninjau
                pengajuanmu dulu, lalu kamu memilih lomba yang mau kamu bimbing.
              </p>
              <div className="mt-8">
                <a
                  href="/apply-mentor"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#8B1E3F] hover:bg-[#FDF2F5] transition-colors"
                >
                  Apply as mentor
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>

            {/* Maskot Kacamata Hitam */}
            <div className="hidden md:block absolute right-10 bottom-0 w-64 h-64 pointer-events-none">
              <img
                src="/img/mascot-mentor.png"
                alt="Maskot Mentor Veteran Achieve"
                className="h-full w-full object-contain object-bottom"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white py-24 md:py-32 text-center">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="mx-auto flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-[#FDF0F3]">
            <img
              src="/img/mascot-cta.png"
              alt="Maskot Semangat"
              className="h-24 w-24 object-contain translate-y-1"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>

          <h2 className="mt-7 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1C1917] leading-tight">
            Lomba berikutnya jangan sampai telat lagi.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base text-[#57534E]">
            Masuk dengan akun kampusmu dan mulai cari lomba serta tim hari ini.
          </p>

          <div className="mt-8">
            <a
              href="/login"
              className="inline-flex items-center gap-2.5 rounded-full bg-[#8B1E3F] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#731733] transition-colors"
            >
              Masuk dengan akun kampus
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#F1E6E9] bg-white pt-16 overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-10 md:grid-cols-12 pb-14">
            {/* Brand Info */}
            <div className="md:col-span-5 space-y-4">
              <BrandLogo />
              <p className="max-w-xs text-sm leading-relaxed text-[#57534E]">
                Platform lomba khusus mahasiswa UPNVJ: cari lomba, bentuk tim
                lewat lobby, dan dapat bimbingan mentor dalam satu tempat.
              </p>
            </div>

            {/* Jelajahi */}
            <div className="md:col-span-3 space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-[#8B1E3F]">
                JELAJAHI
              </p>
              <ul className="space-y-2.5 text-sm text-[#57534E]">
                <li>
                  <a href="#tentang" className="hover:text-[#8B1E3F]">
                    Tentang
                  </a>
                </li>
                <li>
                  <a href="#cara-kerja" className="hover:text-[#8B1E3F]">
                    Cara Kerja
                  </a>
                </li>
                <li>
                  <a href="#paket" className="hover:text-[#8B1E3F]">
                    Paket
                  </a>
                </li>
                <li>
                  <a href="#jadi-mentor" className="hover:text-[#8B1E3F]">
                    Jadi Mentor
                  </a>
                </li>
              </ul>
            </div>

            {/* Kontak */}
            <div className="md:col-span-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-[#8B1E3F]">
                KONTAK
              </p>
              <ul className="space-y-2.5 text-sm text-[#57534E]">
                <li>
                  <a
                    href="mailto:kontak@veteranachieve.id"
                    className="inline-flex items-center gap-2.5 hover:text-[#8B1E3F]"
                  >
                    <Mail className="h-4 w-4 text-[#57534E]" />
                    kontak@veteranachieve.id
                  </a>
                </li>
                <li>
                  <a
                    href="https://instagram.com/veteranachieve"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2.5 hover:text-[#8B1E3F]"
                  >
                    <InstagramIcon className="h-4 w-4 text-[#57534E]" />
                    @veteranachieve
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Copyright & Logo Kampus */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#F1E6E9] py-6 text-xs text-[#78716C]">
            <div className="flex items-center gap-3">
              <img
                src="/img/logo-upnvj.png"
                alt="Kampus Bela Negara UPNVJ"
                className="h-6 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
              <span>© 2026 Veteran Achieve · Kelompok 2 Komorebi</span>
            </div>
            <a href="/privacy" className="hover:text-[#1C1917]">
              Kebijakan Privasi
            </a>
          </div>
        </div>

        {/* Watermark Footer */}
        <div
          aria-hidden="true"
          className="select-none text-center font-extrabold tracking-tight text-[#FCE6EC] text-[13vw] leading-[0.8] -mb-4 pointer-events-none"
        >
          Veteran Achieve
        </div>
      </footer>
    </div>
  );
}
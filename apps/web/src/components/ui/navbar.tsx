/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

export function BrandLogo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 group">
      <img
        src="/img/logo-vachive.png"
        alt="Logo Veteran Achieve"
        className="h-8 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
      />
    </Link>
  );
}

export function Navbar() {
  return (
    <header className="fixed top-5 inset-x-0 z-50 mx-auto max-w-6xl px-4 sm:px-6">
      <div className="flex h-16 items-center justify-between rounded-2xl border border-[#F2DCE2] bg-white/90 px-6 shadow-[0_8px_30px_rgba(139,30,63,0.07)] backdrop-blur-md">
        <BrandLogo />

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#44403C]">
          <Link
            href="/#tentang"
            className="hover:text-[#8B1E3F] transition-colors"
          >
            Tentang
          </Link>
          <Link
            href="/#cara-kerja"
            className="hover:text-[#8B1E3F] transition-colors"
          >
            Cara Kerja
          </Link>
          <Link
            href="/#paket"
            className="hover:text-[#8B1E3F] transition-colors"
          >
            Paket
          </Link>
          <Link
            href="/#jadi-mentor"
            className="hover:text-[#8B1E3F] transition-colors"
          >
            Jadi Mentor
          </Link>
        </nav>

        <Link
          href="/login"
          className="rounded-full bg-[#8B1E3F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#731733] transition-colors"
        >
          Masuk
        </Link>
      </div>
    </header>
  );
}
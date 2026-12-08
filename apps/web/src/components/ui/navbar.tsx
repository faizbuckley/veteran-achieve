"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const NAV_ITEMS = [
  { id: "tentang", label: "Tentang", href: "/#tentang" },
  { id: "cara-kerja", label: "Cara Kerja", href: "/#cara-kerja" },
  { id: "paket", label: "Paket", href: "/#paket" },
  { id: "jadi-mentor", label: "Jadi Mentor", href: "/#jadi-mentor" },
];

export { BrandLogo };

export function Navbar() {
  const pathname = usePathname();
  const [scrolledSection, setScrolledSection] = useState<string>("");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  const isMentorPage =
    pathname?.includes("mentor") || pathname === "/apply-mentor";

  useEffect(() => {
    if (isMentorPage) return;

    const sections = NAV_ITEMS.map((item) =>
      document.getElementById(item.id)
    ).filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setScrolledSection(entry.target.id);
          }
        });
      },
      {
        rootMargin: "-35% 0px -50% 0px",
        threshold: 0,
      }
    );

    sections.forEach((section) => observer.observe(section));

    const handleScroll = () => {
      if (window.scrollY < 200) {
        setScrolledSection("");
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScroll);
    };
  }, [pathname, isMentorPage]);

  const activeSection = isMentorPage
    ? "jadi-mentor"
    : pathname === "/"
      ? scrolledSection
      : "";

  return (
    <header className="fixed top-5 inset-x-0 z-50 mx-auto max-w-6xl px-4 sm:px-6">
      {/* Bar Utama Navbar */}
      <div className="flex h-16 items-center justify-between rounded-2xl border border-[#F2DCE2] bg-white/90 px-6 shadow-[0_8px_30px_rgba(139,30,63,0.07)] backdrop-blur-md">
        <BrandLogo onClick={() => setIsMobileMenuOpen(false)} />

        {/* Menu Navigasi Desktop */}
        <nav className="hidden md:flex items-center gap-8 text-sm">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;

            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setScrolledSection(item.id)}
                className={`transition-colors ${
                  isActive
                    ? "font-semibold text-[#8B1E3F]"
                    : "font-medium text-[#44403C] hover:text-[#8B1E3F]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/ajukan-lomba"
            className="font-semibold text-[#8B1E3F] transition-colors hover:text-[#731733]"
          >
            Ajukan lomba
          </Link>
        </nav>

        {/* Tombol Masuk */}
        <Link
          href="/login"
          className="hidden md:inline-flex rounded-full bg-[#8B1E3F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#731733] transition-colors"
        >
          Masuk
        </Link>

        {/* Tombol Hamburger */}
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          aria-label={isMobileMenuOpen ? "Tutup menu" : "Buka menu"}
          aria-expanded={isMobileMenuOpen}
          className="inline-flex md:hidden items-center justify-center rounded-xl p-2 text-[#44403C] hover:bg-[#FDF0F3] hover:text-[#8B1E3F] transition-colors"
        >
          {isMobileMenuOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </button>
      </div>

      {/* Dropdown Menu Mobile */}
      {isMobileMenuOpen && (
        <div className="mt-2 md:hidden rounded-2xl border border-[#F2DCE2] bg-white/95 p-4 shadow-[0_12px_35px_rgba(139,30,63,0.12)] backdrop-blur-md">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => {
                    setScrolledSection(item.id);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`rounded-xl px-4 py-3 text-sm transition-colors ${
                    isActive
                      ? "bg-[#FDF0F3] font-semibold text-[#8B1E3F]"
                      : "font-medium text-[#44403C] hover:bg-[#FFF6F8] hover:text-[#8B1E3F]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/ajukan-lomba"
              onClick={() => setIsMobileMenuOpen(false)}
              className="rounded-xl px-4 py-3 text-sm font-semibold text-[#8B1E3F] transition-colors hover:bg-[#FFF6F8]"
            >
              Ajukan lomba
            </Link>
          </nav>

          <div className="mt-3 border-t border-[#F2DCE2] pt-3">
            <Link
              href="/login"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block w-full rounded-full bg-[#8B1E3F] py-2.5 text-center text-sm font-semibold text-white hover:bg-[#731733] transition-colors"
            >
              Masuk
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
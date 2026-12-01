/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { id: "tentang", label: "Tentang", href: "/#tentang" },
  { id: "cara-kerja", label: "Cara Kerja", href: "/#cara-kerja" },
  { id: "paket", label: "Paket", href: "/#paket" },
  { id: "jadi-mentor", label: "Jadi Mentor", href: "/#jadi-mentor" },
];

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
  const pathname = usePathname();
  const [scrolledSection, setScrolledSection] = useState<string>("");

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
      <div className="flex h-16 items-center justify-between rounded-2xl border border-[#F2DCE2] bg-white/90 px-6 shadow-[0_8px_30px_rgba(139,30,63,0.07)] backdrop-blur-md">
        <BrandLogo />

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
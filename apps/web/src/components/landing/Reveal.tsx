"use client";

import { useEffect } from "react";

type RevealWindow = Window & { __revealReady?: boolean };

// Pengguna yang meminta gerakan dikurangi tetap mendapat fade, tanpa geser dan blur.
const MODE_SCRIPT = `matchMedia('(prefers-reduced-motion: reduce)').matches?'fade':'full'`;

// Animasi masuk untuk elemen bertanda data-reveal. Elemen dianimasikan saat
// masuk layar, satu kali saja. Setelah selesai, atributnya dilepas supaya
// efek hover dan transisi bawaan elemen kembali normal.
export function RevealOnScroll() {
  useEffect(() => {
    const root = document.documentElement;
    (window as RevealWindow).__revealReady = true;
    // Saat halaman dibuka lewat navigasi (bukan muat ulang), skrip awal tidak jalan.
    if (!root.hasAttribute("data-reveal-on")) {
      root.setAttribute(
        "data-reveal-on",
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "fade" : "full",
      );
    }

    const finish = (el: HTMLElement) => {
      const delay = parseFloat(el.style.getPropertyValue("--reveal-delay")) || 0;
      window.setTimeout(() => {
        el.removeAttribute("data-reveal");
        el.removeAttribute("data-revealed");
      }, delay + 1300);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          observer.unobserve(el);
          el.setAttribute("data-revealed", "");
          finish(el);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );

    document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return null;
}

// Dipasang sebelum konten supaya elemen sudah tersembunyi sejak awal (tanpa kedip).
// Kalau JavaScript gagal dimuat, semua elemen ditampilkan lagi setelah 2,5 detik.
const BOOT = `(function(){try{var r=document.documentElement;r.setAttribute('data-reveal-on',${MODE_SCRIPT});setTimeout(function(){if(!window.__revealReady)r.removeAttribute('data-reveal-on')},2500)}catch(e){}})();`;

export function RevealBoot() {
  return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
}

"use client";

import { useEffect, useRef } from "react";

// Video diputar saat kotaknya terlihat di layar dan dijeda lagi saat keluar,
// supaya tidak makan baterai dan kuota ketika pengguna sudah menggulir jauh.
export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // Pengguna yang mematikan animasi cukup melihat poster.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.35 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative mx-auto aspect-[1236/607] w-full max-w-[1008px] overflow-hidden rounded-2xl border-4 border-[#eadfe2] bg-white sm:border-[7px]">
      <video
        ref={ref}
        className="block size-full object-cover"
        poster="/videos/hero-v5-kotak-poster.jpg"
        muted
        loop
        playsInline
        preload="metadata"
        aria-label="Cuplikan cara kerja Veteran Achieve"
      >
        <source src="/videos/hero-v5-kotak.webm" type="video/webm" />
        <source src="/videos/hero-v5-kotak.mp4" type="video/mp4" />
      </video>
    </div>
  );
}

"use client";

/* eslint-disable @next/next/no-img-element */
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LineIllustration } from "@/components/lomba/LineIllustration";
import { buttonVariants } from "@/components/ui/button";
import type { Competition } from "@/data/competitions";
import { formatFee } from "@/lib/competition-format";
import { cn } from "@/lib/utils";

const AUTOPLAY_MS = 6000;
/** Geseran sejauh ini sudah dianggap drag, bukan klik. */
const DRAG_START_PX = 8;
/** Geseran sejauh ini memindahkan slide. */
const SWIPE_PX = 50;

const CTA = cn(
  buttonVariants({ variant: "pill" }),
  "mt-auto gap-2.5 bg-white px-4 font-semibold text-brand-700 hover:bg-brand-50",
);
const SLIDE = "flex flex-col items-start gap-2 p-6 pb-3 md:px-8 md:pb-6";

/** Posisi slide relatif terhadap yang aktif, memutar: slide terakhir ada di kiri slide pertama. */
function relativeOffset(slide: number, current: number, count: number): number {
  const forward = (slide - current + count) % count;
  return forward > count / 2 ? forward - count : forward;
}

export function HeroCarousel({ slides, name }: { slides: Competition[]; name: string }) {
  const [index, setIndex] = useState(0);
  /** Perpindahan otomatis dianimasikan lebih pelan daripada yang manual. */
  const [auto, setAuto] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  /** null = tidak sedang ditarik. */
  const [dragX, setDragX] = useState<number | null>(null);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(false);

  const count = slides.length;
  const current = count > 0 ? index % count : 0;
  const paused = hovered || keyboardFocus || dragX !== null;
  const show = (next: number) => {
    // Setelah geser manual autoplay lanjut, walau kursor masih di atas carousel.
    setHovered(false);
    setAuto(false);
    setIndex(next);
  };
  const go = (step: number) => show((current + step + count) % count);

  // Timer dimulai ulang setiap slide berganti, termasuk saat diganti manual.
  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => {
      setAuto(true);
      setIndex((current + 1) % count);
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [current, count, paused]);

  function handlePointerDown(event: PointerEvent) {
    suppressClick.current = false;
    if (count < 2 || event.button !== 0) return;
    pointerStart.current = { x: event.clientX, y: event.clientY };
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const start = pointerStart.current;
    if (!start) return;
    const x = event.clientX - start.x;
    if (dragX === null) {
      const horizontal = Math.abs(x) > Math.abs(event.clientY - start.y);
      if (Math.abs(x) < DRAG_START_PX || !horizontal) return;
      // Capture baru dipasang di sini supaya klik biasa pada tautan dan titik tetap jalan.
      event.currentTarget.setPointerCapture(event.pointerId);
      suppressClick.current = true;
    }
    setDragX(x);
  }

  function handlePointerEnd(event: PointerEvent) {
    pointerStart.current = null;
    if (dragX === null) return;
    if (event.type === "pointerup" && Math.abs(dragX) > SWIPE_PX) go(dragX < 0 ? 1 : -1);
    setHovered(false);
    setDragX(null);
  }

  // Melepas drag di atas tautan tidak boleh membuka halaman.
  function handleClickCapture(event: MouseEvent) {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (count < 2 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    event.preventDefault();
    go(event.key === "ArrowRight" ? 1 : -1);
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Lomba pilihan"
      onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={(event) => {
        setHovered(false);
        if (dragX === null) pointerStart.current = null;
        else handlePointerEnd(event);
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onClickCapture={handleClickCapture}
      onKeyDown={handleKeyDown}
      onFocus={(event) => setKeyboardFocus(event.target.matches(":focus-visible"))}
      onBlur={() => setKeyboardFocus(false)}
      onDragStart={(event) => event.preventDefault()}
      className={cn(
        "relative isolate flex min-h-[300px] touch-pan-y flex-col overflow-hidden rounded-3xl bg-linear-[160deg] from-brand-500 from-0% via-brand-600 via-40% to-brand-700 to-75% text-white select-none",
        count > 1 && (dragX === null ? "cursor-grab" : "cursor-grabbing"),
      )}
    >
      <img
        src="/img/beranda/eve-glow.svg"
        alt=""
        className="pointer-events-none absolute top-1 right-[38px] -z-10 hidden h-[272px] w-[320px] max-w-none lg:block"
      />
      <LineIllustration
        tone="hero"
        className="absolute top-[132px] right-[-31px] -z-10 hidden h-[186px] w-[620px] opacity-41 md:block"
      />
      <img
        src="/img/lomba/eve-trophy.png"
        alt=""
        className="pointer-events-none absolute top-4 right-[60px] hidden size-[232px] object-contain lg:block"
      />

      {count === 0 ? (
        <div className={cn(SLIDE, "flex-1")}>
          <p className="text-sm font-semibold">Halo, {name}</p>
          <h2 className="text-3xl font-bold tracking-tight">Temukan lomba berikutnya</h2>
          <Link href="/lomba" className={CTA}>
            Jelajahi lomba
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      ) : (
        // Semua slide ditumpuk di sel grid yang sama, jadi tinggi mengikuti slide tertinggi.
        <div aria-live={paused ? "polite" : "off"} className="grid flex-1">
          {slides.map((slide, position) => {
            const offset = relativeOffset(position, current, count);
            return (
              <div
                key={slide.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${position + 1} dari ${count}`}
                inert={offset !== 0}
                style={{ transform: `translateX(calc(${offset * 100}% + ${dragX ?? 0}px))` }}
                className={cn(
                  SLIDE,
                  "[grid-area:1/1]",
                  // Teks memudar saat keluar; saat ditarik slide tetangga harus terlihat.
                  offset !== 0 && dragX === null && "opacity-0",
                  // Slide yang jauh dipindahkan tanpa animasi supaya tidak melintas.
                  dragX === null && Math.abs(offset) <= 1
                    ? cn(
                        "transition-[transform,opacity] will-change-transform motion-reduce:transition-none",
                        auto
                          ? "duration-1000 ease-[cubic-bezier(0.65,0,0.35,1)]"
                          : "duration-500 ease-out",
                      )
                    : "transition-none",
                )}
              >
                <div className="flex w-full max-w-[430px] flex-1 flex-col items-start gap-2">
                  <p className="text-sm font-semibold">Halo, {name}</p>
                  <h2 className="line-clamp-2 text-3xl font-bold tracking-tight md:text-[40px] md:leading-12">
                    {slide.title}
                  </h2>
                  <p className="line-clamp-2 text-sm font-normal">{slide.description}</p>
                  <p className="text-xs">
                    {[slide.category?.name, formatFee(slide.fee)].filter(Boolean).join(" · ")}
                  </p>
                  <Link
                    href={`/lomba/${slide.slug}`}
                    draggable={false}
                    aria-label={`Jelajahi lomba ${slide.title}`}
                    className={CTA}
                  >
                    Jelajahi lomba
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Slide berikutnya"
            className="absolute top-0 right-0 hidden h-[244px] w-[352px] cursor-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:ring-inset lg:block"
          />
          <div className="flex justify-center gap-1 pb-3 md:absolute md:bottom-[17px] md:left-1/2 md:-translate-x-1/2 md:pb-0">
            {slides.map((item, dot) => (
              <button
                key={item.id}
                type="button"
                onClick={() => show(dot)}
                aria-label={`Slide ${dot + 1}: ${item.title}`}
                aria-current={dot === current}
                className="h-7 w-6 cursor-pointer rounded-full outline-none focus-visible:ring-3 focus-visible:ring-white/60"
              >
                <img
                  src={dot === current ? "/img/beranda/dot-active.svg" : "/img/beranda/dot.svg"}
                  alt=""
                  className="block size-full"
                />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

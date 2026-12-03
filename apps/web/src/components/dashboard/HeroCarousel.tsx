"use client";

/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LineIllustration } from "@/components/lomba/LineIllustration";
import { buttonVariants } from "@/components/ui/button";
import type { Competition } from "@/data/competitions";
import { formatFee } from "@/lib/competition-format";
import { cn } from "@/lib/utils";

const SWIPE_PX = 40;

export function HeroCarousel({ slides, name }: { slides: Competition[]; name: string }) {
  const [index, setIndex] = useState(0);
  const touchStart = useRef<number | null>(null);

  const count = slides.length;
  const current = count > 0 ? index % count : 0;
  const slide = slides[current];
  const go = (step: number) => setIndex((current + step + count) % count);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Lomba pilihan"
      onTouchStart={(event) => {
        touchStart.current = event.touches[0].clientX;
      }}
      onTouchEnd={(event) => {
        if (touchStart.current === null || count < 2) return;
        const delta = event.changedTouches[0].clientX - touchStart.current;
        touchStart.current = null;
        if (Math.abs(delta) > SWIPE_PX) go(delta < 0 ? 1 : -1);
      }}
      className="relative isolate flex min-h-[300px] flex-col overflow-hidden rounded-3xl bg-linear-[160deg] from-brand-500 from-0% via-brand-600 via-40% to-brand-700 to-75% p-6 text-white md:px-8"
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

      {slide ? (
        <div aria-live="polite" className="flex max-w-[430px] flex-1 flex-col items-start gap-2">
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
            aria-label={`Jelajahi lomba ${slide.title}`}
            className={cn(
              buttonVariants({ variant: "pill" }),
              "mt-auto gap-2.5 bg-white px-4 font-semibold text-brand-700 hover:bg-brand-50",
            )}
          >
            Jelajahi lomba
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="flex max-w-[430px] flex-1 flex-col items-start gap-2">
          <p className="text-sm font-semibold">Halo, {name}</p>
          <h2 className="text-3xl font-bold tracking-tight">Temukan lomba berikutnya</h2>
          <Link
            href="/lomba"
            className={cn(
              buttonVariants({ variant: "pill" }),
              "mt-auto gap-2.5 bg-white px-4 font-semibold text-brand-700 hover:bg-brand-50",
            )}
          >
            Jelajahi lomba
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      )}

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Slide berikutnya"
            className="absolute top-0 right-0 hidden h-[244px] w-[352px] cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:ring-inset lg:block"
          />
          <div className="mt-3 flex justify-center gap-1 md:absolute md:bottom-[17px] md:left-1/2 md:mt-0 md:-translate-x-1/2">
            {slides.map((item, dot) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setIndex(dot)}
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

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { formatLongDate } from "@/lib/competition-format";
import { daysUntil, progressOf, type NextEvent } from "@/lib/my-competitions";
import { cn } from "@/lib/utils";

export function NextBanner({ event, now }: { event: NextEvent; now: number }) {
  const { competition, date, label } = event;
  const days = daysUntil(date, now);

  return (
    <section
      aria-label="Lomba terdekat"
      className="relative isolate flex items-center gap-6 overflow-hidden rounded-3xl bg-linear-to-r from-[#e62f5f] to-[#f28a6b] p-6 text-white"
    >
      <img
        alt=""
        src="/img/lomba-saya/banner-art.svg"
        className="pointer-events-none absolute top-9 right-6 -z-10 hidden max-w-none md:block"
      />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <p className="font-display text-[13px] font-medium tracking-wide text-orange-100">
          Lomba terdekat
        </p>
        <h2 className="text-2xl font-bold tracking-tight break-words sm:text-[28px]">
          {competition.kegiatan.title} · {days <= 0 ? "Hari ini" : `H-${days}`}
        </h2>
        <p className="text-sm font-normal text-white/90">
          {[
            competition.lobby.teamName,
            progressOf(competition).badge,
            `${label} ${formatLongDate(date)}`,
          ].join(" · ")}
        </p>
        <Link
          href="/mentoring"
          className={cn(
            buttonVariants({ variant: "pill", size: "xl" }),
            "bg-white px-6 text-base font-semibold text-primary hover:bg-brand-50",
          )}
        >
          Jadwalkan sesi
        </Link>
      </div>
      <img
        alt=""
        src="/img/lomba-saya/mascot-schedule.png"
        width={166}
        height={166}
        className="hidden shrink-0 sm:block"
      />
    </section>
  );
}

"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { LineIllustration } from "@/components/lomba/LineIllustration";
import { buttonVariants } from "@/components/ui/button";
import type { Competition } from "@/data/competitions";
import { formatFee, formatPlace, formatShortDate, formatTeam } from "@/lib/competition-format";
import { cn } from "@/lib/utils";

export function FeaturedBanner({ competition }: { competition: Competition }) {
  const team = formatTeam(competition);

  return (
    <section className="relative isolate flex items-center gap-6 overflow-hidden rounded-3xl bg-linear-[170deg] from-brand-500 from-0% via-brand-600 via-40% to-brand-700 to-75% p-6 text-white">
      <LineIllustration
        tone="hero"
        className="absolute right-6 bottom-0 -z-10 hidden h-[182px] w-[606px] opacity-22 md:block"
      />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <p className="font-display text-[13px] font-medium tracking-wide text-orange-200">
          Sorotan pekan ini
        </p>
        <h2 className="text-2xl font-bold tracking-tight sm:text-[28px]">{competition.title}</h2>
        <p className="text-sm font-normal text-white/80">
          {[
            formatFee(competition.fee),
            formatPlace(competition),
            competition.tipePeserta === "TIM" ? `${team} orang` : team,
            `Tutup ${formatShortDate(competition.deadline)}`,
          ].join(" · ")}
        </p>
        <Link
          href={`/lomba/${competition.slug}`}
          className={cn(
            buttonVariants({ variant: "pill" }),
            "bg-white px-6 font-semibold text-primary hover:bg-brand-50",
          )}
        >
          Lihat lomba
        </Link>
      </div>
      <img
        src="/img/lomba/eve-trophy.png"
        alt=""
        className="hidden size-[166px] shrink-0 object-contain lg:block"
      />
    </section>
  );
}

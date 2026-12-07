/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { formatFee, MODE_LABEL } from "@/lib/competition-format";
import { formatDayDate, formatTime, isThisWeek } from "@/lib/seminar-format";
import type { Seminar } from "@/lib/seminars";
import { cn } from "@/lib/utils";

/** Sorotan seminar terdekat. */
export function SeminarBanner({ seminar, now }: { seminar: Seminar; now: number }) {
  return (
    <section
      aria-label="Seminar terdekat"
      className="relative isolate flex items-center gap-6 overflow-hidden rounded-3xl bg-linear-[170deg] from-brand-500 from-0% via-brand-600 via-40% to-brand-700 to-75% p-6 text-white"
    >
      <img
        alt=""
        src="/img/seminar/banner-art.svg"
        className="pointer-events-none absolute top-9 right-6 -z-10 hidden max-w-none md:block"
      />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <p className="font-display text-[13px] font-medium tracking-wide text-orange-200">
          {isThisWeek(seminar.startsAt, now) ? "Seminar pekan ini" : "Seminar terdekat"}
        </p>
        <h2 className="text-2xl font-bold tracking-tight break-words sm:text-[28px]">{seminar.title}</h2>
        <p className="text-sm font-normal text-white/80">
          {[
            formatDayDate(seminar.startsAt),
            formatTime(seminar.startsAt),
            MODE_LABEL[seminar.mode],
            formatFee(seminar.fee),
          ].join(" · ")}
        </p>
        <Link
          href={`/seminar/${seminar.id}`}
          className={cn(
            buttonVariants({ variant: "pill", size: "xl" }),
            "bg-white px-6 text-base font-semibold text-primary hover:bg-brand-50",
          )}
        >
          Lihat seminar
        </Link>
      </div>
      <img
        alt=""
        src="/img/seminar/mascot-announce.png"
        width={166}
        height={166}
        className="hidden shrink-0 sm:block"
      />
    </section>
  );
}

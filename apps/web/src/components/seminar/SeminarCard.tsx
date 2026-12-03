import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { formatFee } from "@/lib/competition-format";
import { formatCardDate, formatTime, formatVenue } from "@/lib/seminar-format";
import type { Seminar } from "@/lib/seminars";
import { cn } from "@/lib/utils";

const CARD = "flex h-full flex-col items-start gap-4 rounded-2xl border border-brand-100 bg-card p-4";

export function SeminarBadge() {
  return (
    <span className="rounded-full bg-brand-50 px-2 py-1 text-xs font-medium text-brand-700">
      Seminar
    </span>
  );
}

export function SeminarCard({ seminar }: { seminar: Seminar }) {
  return (
    <article className={CARD}>
      <SeminarBadge />
      <h3 className="text-xl font-medium break-words">{seminar.title}</h3>
      <div className="flex flex-col gap-1 text-sm font-normal text-muted-foreground">
        <p className="text-foreground">{seminar.organizer}</p>
        <p>
          {[
            formatCardDate(seminar.startsAt),
            formatTime(seminar.startsAt),
            formatFee(seminar.fee),
          ].join(" · ")}
        </p>
        <p className="break-words">{formatVenue(seminar)}</p>
      </div>
      <Link
        href={`/seminar/${seminar.id}`}
        aria-label={`Lihat seminar ${seminar.title}`}
        // mt-auto: tombol sejajar walau judul kartu tidak sama panjang.
        className={cn(buttonVariants({ variant: "pill", size: "xl" }), "mt-auto px-6 text-base font-semibold")}
      >
        Lihat seminar
      </Link>
    </article>
  );
}

export function SeminarCardSkeleton() {
  return (
    <div className={cn(CARD, "animate-pulse motion-reduce:animate-none")}>
      <div className="h-3 w-1/3 rounded-full bg-brand-50" />
      <div className="h-3 w-4/5 rounded-full bg-brand-50" />
      <div className="h-3 w-2/3 rounded-full bg-brand-50" />
      <div className="h-6 w-1/4 rounded-full bg-brand-50" />
    </div>
  );
}

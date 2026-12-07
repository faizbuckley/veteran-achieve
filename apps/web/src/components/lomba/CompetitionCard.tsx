"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Calendar, MapPin, Trophy, Users, type LucideIcon } from "lucide-react";
import { CompetitionCover } from "@/components/lomba/CompetitionCover";
import { StatusBadge } from "@/components/lomba/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import type { Competition } from "@/data/competitions";
import {
  LEVEL_LABEL,
  formatFee,
  formatPeriod,
  formatPlace,
  formatPrizeShort,
  formatTeam,
  getStatus,
} from "@/lib/competition-format";
import { cn } from "@/lib/utils";

const SHELL =
  "flex flex-col gap-4 rounded-2xl border border-brand-100 bg-card p-4 sm:flex-row sm:items-center sm:gap-6";
const COVER = "h-44 w-full shrink-0 rounded-2xl sm:h-[178px] sm:w-48";

function InfoChip({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-lg border border-brand-100 bg-background px-2 py-1.5 text-xs text-muted-foreground">
      <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
      {children}
    </li>
  );
}

interface CompetitionCardProps {
  competition: Competition;
  now: number;
  /** Tombol tambahan di sebelah "Lihat detail", mis. Simpan. */
  action?: ReactNode;
}

export function CompetitionCard({ competition, now, action }: CompetitionCardProps) {
  const { branches, participantCount, prizePool } = competition;

  return (
    <article
      className={cn(
        SHELL,
        "group relative transition hover:border-brand-300 hover:shadow-md has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
      )}
    >
      <CompetitionCover competition={competition} className={COVER} />

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col-reverse items-start gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
            {/* after:inset-0 membuat seluruh kartu bisa diklik lewat satu tautan. */}
            <Link
              href={`/lomba/${competition.slug}`}
              className="outline-none after:absolute after:inset-0 after:rounded-2xl"
            >
              {competition.title}
            </Link>
          </h3>
          <StatusBadge status={getStatus(competition, now)} />
        </div>

        <p className="text-sm font-semibold text-brand-700">
          {[competition.category?.name, LEVEL_LABEL[competition.tingkat]].filter(Boolean).join(" · ")}
        </p>

        <ul className="flex flex-wrap gap-x-2 gap-y-1.5">
          <InfoChip icon={Calendar}>
            {formatPeriod(competition.registrationOpenAt, competition.deadline)}
          </InfoChip>
          <InfoChip icon={MapPin}>
            {`${formatPlace(competition)} · ${formatTeam(competition)}`}
          </InfoChip>
          {participantCount !== undefined && (
            <InfoChip icon={Users}>{`${participantCount} peserta di VA`}</InfoChip>
          )}
          <InfoChip icon={Trophy}>
            {[formatFee(competition.fee), prizePool ? formatPrizeShort(prizePool) : null]
              .filter(Boolean)
              .join(" · ")}
          </InfoChip>
        </ul>

        {competition.description && (
          <p className="line-clamp-2 text-sm font-normal text-muted-foreground">
            {competition.description}
          </p>
        )}
        {branches && branches.length > 0 && (
          <p className="text-sm font-normal text-muted-foreground">
            {branches.length} cabang · {branches.map((branch) => branch.name).join(", ")}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Penyelenggara</p>
            <p className="text-sm font-semibold">{competition.organizer}</p>
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            {/* z-10 agar tombol tetap bisa diklik di atas tautan selebar kartu. */}
            {action && <div className="relative z-10">{action}</div>}
            <span
              aria-hidden="true"
              className={cn(
                buttonVariants({ variant: "pill" }),
                "flex-1 px-6 font-semibold group-hover:bg-primary/85 sm:flex-none",
              )}
            >
              Lihat detail
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

export function CompetitionCardSkeleton() {
  return (
    <div aria-hidden="true" className={cn(SHELL, "animate-pulse motion-reduce:animate-none")}>
      <div className={cn(COVER, "bg-muted")} />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="h-7 w-2/3 rounded-lg bg-muted" />
        <div className="h-4 w-1/3 rounded bg-muted" />
        <div className="h-7 w-full rounded-lg bg-muted sm:w-3/4" />
        <div className="h-4 w-full rounded bg-muted" />
        <div className="flex items-end justify-between gap-3">
          <div className="h-9 w-40 rounded-lg bg-muted" />
          <div className="h-11 w-32 rounded-full bg-muted" />
        </div>
      </div>
    </div>
  );
}

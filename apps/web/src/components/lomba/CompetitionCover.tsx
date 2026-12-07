/* eslint-disable @next/next/no-img-element */
import { Trophy } from "lucide-react";
import type { Competition } from "@/data/competitions";
import { cn } from "@/lib/utils";

interface CompetitionCoverProps {
  competition: Competition;
  alt?: string;
  className?: string;
}

/** Poster lomba; tanpa posterUrl tampil placeholder berisi nama kategori. */
export function CompetitionCover({ competition, alt = "", className }: CompetitionCoverProps) {
  if (competition.posterUrl) {
    return <img src={competition.posterUrl} alt={alt} className={cn("object-cover", className)} />;
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex flex-col items-center justify-center gap-2 bg-linear-to-br from-brand-500 to-brand-700 p-4 text-center text-white",
        className,
      )}
    >
      <Trophy className="size-10 opacity-80" strokeWidth={1.5} />
      <span className="font-display text-base font-bold">
        {competition.category?.name ?? "Lomba"}
      </span>
    </div>
  );
}

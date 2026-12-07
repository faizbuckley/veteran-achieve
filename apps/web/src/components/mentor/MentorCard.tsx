import Link from "next/link";
import { formatRupiah } from "@/data/membership";
import { formatRating, formatSlot, type MentorCardData } from "@/lib/mentors";
import { cn } from "@/lib/utils";
import { MentorAvatar, Pill, TierBadge } from "./parts";

/** Figma: MentorCard (node 328:3092). Seluruh kartu menuju profil mentor. */
export function MentorCard({ mentor, href }: { mentor: MentorCardData; href: string }) {
  const paused = mentor.availability === "JEDA";

  return (
    <Link
      href={href}
      aria-label={`Lihat profil mentor ${mentor.name}`}
      className="group flex flex-col gap-3.5 rounded-2xl border border-[#eadfe2] bg-white p-5 outline-none transition duration-200 hover:-translate-y-0.5 hover:border-[#f5b8c6] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 motion-reduce:transform-none"
    >
      <div className="flex items-center gap-3">
        <MentorAvatar name={mentor.name} avatarUrl={mentor.avatarUrl} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="truncate font-display text-xl leading-7 font-medium text-[#1c1316]">{mentor.name}</h3>
          <div className="flex min-w-0 items-center gap-1.5">
            <TierBadge tier={mentor.tier} />
            {mentor.reason && (
              <span className="truncate text-xs leading-4 font-medium text-[#7d6a70]">{mentor.reason}</span>
            )}
          </div>
        </div>
      </div>

      <p className="flex items-center gap-1 text-sm leading-5 font-semibold">
        <span aria-hidden="true" className="text-[#ffc857]">
          ★
        </span>
        {mentor.ratingCount > 0 ? (
          <>
            <span className="text-[#1c1316]">{formatRating(mentor.ratingAvg)}</span>
            <span className="text-xs leading-4 font-medium text-[#7d6a70]">({mentor.teamsGuided} tim dibimbing)</span>
          </>
        ) : (
          <span className="text-xs leading-4 font-medium text-[#7d6a70]">
            Belum ada ulasan · {mentor.teamsGuided} tim dibimbing
          </span>
        )}
      </p>

      {mentor.expertise.length > 0 && (
        <ul aria-label="Keahlian" className="flex flex-wrap gap-1.5">
          {mentor.expertise.map((skill) => (
            <li key={skill}>
              <Pill>{skill}</Pill>
            </li>
          ))}
        </ul>
      )}

      <p className="text-sm leading-5 font-normal text-[#5c4b50]">
        Bersedia membimbing:{" "}
        {mentor.competitions.length > 0 ? mentor.competitions.map((c) => c.title).join(", ") : "Belum ada lomba"}
      </p>

      <div aria-hidden="true" className="h-px bg-[#eadfe2]" />

      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 font-medium">
          <p className="font-display text-xl leading-7 text-[#1c1316]">{formatRupiah(mentor.price)}</p>
          <p className="text-xs leading-4 text-[#7d6a70]">per paket · 2 sesi</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-0.5">
          {paused ? (
            <p className="text-xs leading-4 font-medium text-[#7d6a70]">Sedang jeda</p>
          ) : (
            <>
              <p className="text-xs leading-4 font-medium text-[#7d6a70]">Slot terdekat</p>
              <p className="text-sm leading-5 font-semibold text-[#7a1530]">
                {mentor.nearestSlot ? formatSlot(mentor.nearestSlot.startsAt) : "Lihat di profil"}
              </p>
            </>
          )}
        </div>
      </div>

      <p className="text-sm leading-5 font-semibold text-[#7a1530]">{availabilityText(mentor)}</p>

      <span
        className={cn(
          "mt-auto inline-flex min-h-10 w-full items-center justify-center rounded-full px-4 text-sm font-semibold text-[#9b1b3d] transition-colors",
          paused ? "group-hover:bg-[#fdf0f3]" : "border-[1.5px] border-[#9b1b3d] bg-white group-hover:bg-[#fdf0f3]",
        )}
      >
        Lihat profil mentor
      </span>
    </Link>
  );
}

function availabilityText(mentor: MentorCardData) {
  if (mentor.availability === "JEDA") return "Sedang jeda";
  if (mentor.availability === "PENUH") return "Kuota minggu ini penuh";
  return `Sisa ${mentor.freeThisWeek} sesi minggu ini`;
}

export function MentorCardSkeleton() {
  return (
    <div className="flex flex-col gap-3.5 rounded-2xl border border-[#eadfe2] bg-white p-5">
      <div className="flex items-center gap-3">
        <div className="size-13 rounded-3xl bg-muted" />
        <div className="flex flex-1 flex-col gap-2">
          <div className="h-5 w-2/3 rounded bg-muted" />
          <div className="h-4 w-1/2 rounded bg-muted" />
        </div>
      </div>
      <div className="h-4 w-1/3 rounded bg-muted" />
      <div className="flex gap-1.5">
        <div className="h-6 w-14 rounded-full bg-muted" />
        <div className="h-6 w-20 rounded-full bg-muted" />
      </div>
      <div className="h-10 rounded bg-muted" />
      <div className="h-px bg-[#eadfe2]" />
      <div className="h-12 rounded bg-muted" />
      <div className="h-10 rounded-full bg-muted" />
    </div>
  );
}

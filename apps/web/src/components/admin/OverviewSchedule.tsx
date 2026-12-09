"use client";

import { formatRupiah, type Overview, type OverviewSession } from "@/lib/admin";
import { cn } from "@/lib/utils";
import { CardHead, PANEL, clock, count, dateKey, dayNumber, fullDate, periodCopy, weekdayShort } from "./OverviewParts";
import { Badge, type BadgeTone } from "./parts";

const MAX_SESSIONS = 4;

function sessionBadge(session: OverviewSession, now: string): { tone: BadgeTone; label: string } {
  if (session.state === "SELESAI") return { tone: "success", label: "Selesai" };
  const at = new Date(now).getTime();
  if (at < new Date(session.startsAt).getTime()) return { tone: "neutral", label: "Terjadwal" };
  if (at < new Date(session.endsAt).getTime()) return { tone: "brand", label: "Berlangsung" };
  return { tone: "neutral", label: "Lewat jadwal" };
}

export function SessionsCard({ overview }: { overview: Overview }) {
  const { days, today } = overview.sessions;
  const todayKey = dateKey(overview.generatedAt);
  const shown = today.slice(0, MAX_SESSIONS);

  return (
    <section className={cn(PANEL, "gap-3.5")}>
      <CardHead
        title="Sesi mentoring hari ini"
        caption={fullDate(overview.generatedAt)}
        href="/admin/rekap-honor"
        linkLabel="Rekap honor"
      />

      <ol aria-label="Sesi mentoring minggu ini" className="flex w-full gap-1">
        {days.map((day) => {
          const isToday = dateKey(day.date) === todayKey;
          return (
            <li
              key={day.date}
              aria-current={isToday ? "date" : undefined}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-[10px] py-2",
                isToday && "bg-[#9b1b3d]",
              )}
            >
              <span className={cn("text-xs leading-4 font-medium", isToday ? "text-white" : "text-[#5c4b50]")}>
                {weekdayShort(day.date)}
              </span>
              <span className={cn("text-base leading-6 font-semibold", isToday ? "text-white" : "text-[#1c1316]")}>
                {dayNumber(day.date)}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "size-[5px] rounded-full",
                  day.count === 0 ? "invisible" : isToday ? "bg-white" : "bg-[#f0a184]",
                )}
              />
              <span className="sr-only">{day.count > 0 ? `${count(day.count)} sesi` : "tidak ada sesi"}</span>
            </li>
          );
        })}
      </ol>

      {shown.length === 0 ? (
        <p className="py-2 text-sm leading-5 text-[#5c4b50]">Belum ada sesi terjadwal hari ini.</p>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {shown.map((session) => {
            const badge = sessionBadge(session, overview.generatedAt);
            return (
              <li key={session.id} className="flex items-center gap-3">
                <span className="w-11 shrink-0 text-sm leading-5 font-semibold text-[#1c1316]">{clock(session.startsAt)}</span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5" title={`Mentor: ${session.mentor}`}>
                  <span className="truncate text-sm leading-5 font-semibold text-[#1c1316]">{session.participant}</span>
                  <span className="truncate text-xs leading-4 font-medium text-[#5c4b50]">{session.team ?? "Tanpa tim"}</span>
                </div>
                <Badge tone={badge.tone}>{badge.label}</Badge>
              </li>
            );
          })}
          {today.length > shown.length && (
            <li className="text-xs leading-4 font-medium text-[#5c4b50]">
              +{count(today.length - shown.length)} sesi lain hari ini
            </li>
          )}
        </ul>
      )}
    </section>
  );
}

export function PaymentsCard({ overview }: { overview: Overview }) {
  const { total, count: paid, failed24h } = overview.payments;
  return (
    <section className={cn(PANEL, "gap-1.5")}>
      <CardHead title={periodCopy(overview).paymentTitle} href="/admin/transaksi" linkLabel="Lihat transaksi" />
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-display text-[28px] leading-9 font-bold tracking-[-0.14px] text-[#1c1316]">{formatRupiah(total)}</span>
        <span className="text-sm leading-5 text-[#5c4b50]">{count(paid)} transaksi</span>
      </div>
      {failed24h > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="warn">{count(failed24h)} gagal</Badge>
          <span className="text-xs leading-4 font-medium text-[#5c4b50]">dalam 24 jam terakhir, perlu dicek</span>
        </div>
      ) : (
        <p className="text-xs leading-4 font-medium text-[#5c4b50]">Tidak ada transaksi gagal dalam 24 jam terakhir.</p>
      )}
    </section>
  );
}

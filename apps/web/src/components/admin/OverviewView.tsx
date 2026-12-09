"use client";

import { useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FileText, GraduationCap, Trophy, Users, type LucideIcon } from "lucide-react";
import { useAdminData } from "@/hooks/useAdminData";
import { getOverview, type Overview, type OverviewPeriod } from "@/lib/admin";
import { cn } from "@/lib/utils";
import { CategoryCard, TrendCard } from "./OverviewCharts";
import { count, delta, periodCopy } from "./OverviewParts";
import { QueueCard } from "./OverviewQueue";
import { PaymentsCard, SessionsCard } from "./OverviewSchedule";
import { ErrorState, FOCUS_RING, FilterChip } from "./parts";

const PERIODS: { value: OverviewPeriod; label: string }[] = [
  { value: "7d", label: "7 hari" },
  { value: "month", label: "Bulan ini" },
  { value: "3m", label: "3 bulan" },
];

const parsePeriod = (value: string | null): OverviewPeriod => (value === "7d" || value === "3m" ? value : "month");

export function OverviewView() {
  const router = useRouter();
  const params = useSearchParams();
  const period = parsePeriod(params.get("periode"));
  const loader = useCallback(() => getOverview(period), [period]);
  const { state, reload } = useAdminData(loader);
  const data = state.data;
  // Saat ganti periode, data periode lama tetap tampil (diredupkan) sampai data baru datang.
  const stale = state.status === "loading" && data !== undefined;

  const choose = (next: OverviewPeriod) => {
    if (next === period) return;
    router.replace(next === "month" ? "/admin" : `/admin?periode=${next}`, { scroll: false });
  };

  return (
    <>
      <header className="flex w-full flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-1 basis-80 flex-col gap-1">
          <h1 className="font-display text-3xl leading-10 font-bold tracking-[-0.4px] text-[#1c1316] md:text-[40px] md:leading-12">
            Overview
          </h1>
          <p className="text-sm leading-5 text-[#5c4b50]">
            Pantau lomba, tim, mentoring, dan antrean verifikasi di satu layar.
            {data && !stale && state.status !== "error" ? ` ${periodCopy(data).dataLabel}` : ""}
          </p>
        </div>
        <div role="group" aria-label="Periode" className="flex flex-wrap items-center gap-2">
          <span className="text-xs leading-4 font-medium text-[#5c4b50]">Periode</span>
          {PERIODS.map((p) => (
            <FilterChip key={p.value} selected={period === p.value} onClick={() => choose(p.value)}>
              {p.label}
            </FilterChip>
          ))}
        </div>
      </header>

      {state.status === "error" ? (
        <ErrorState message={state.message} onRetry={reload} />
      ) : !data ? (
        <OverviewSkeleton />
      ) : (
        <div
          aria-busy={stale}
          className={cn("flex w-full flex-col gap-5 transition-opacity", stale && "pointer-events-none opacity-60")}
        >
          <Metrics overview={data} />
          <div className="grid w-full grid-cols-1 gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <TrendCard overview={data} />
            <CategoryCard overview={data} />
          </div>
          <div className="grid w-full grid-cols-1 gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <QueueCard overview={data} onChanged={reload} />
            <div className="flex min-w-0 flex-col gap-5">
              <SessionsCard overview={data} />
              <PaymentsCard overview={data} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Metrics({ overview }: { overview: Overview }) {
  const { activeLomba, teamsFormed, sessions, queue } = overview.metrics;
  const { compare } = periodCopy(overview);
  return (
    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard
        href="/admin/lomba"
        icon={Trophy}
        label="Lomba aktif"
        value={activeLomba.value}
        note={delta(activeLomba.value, activeLomba.previous, compare)}
      />
      <MetricCard
        href="/admin/pengguna"
        icon={Users}
        label="Tim terbentuk"
        value={teamsFormed.value}
        note={delta(teamsFormed.value, teamsFormed.previous, compare)}
      />
      <MetricCard
        href="/admin/mentor"
        icon={GraduationCap}
        label="Sesi mentoring berjalan"
        value={sessions.open}
        note={sessions.today > 0 ? `${count(sessions.today)} sesi terjadwal hari ini` : "Belum ada sesi terjadwal hari ini"}
      />
      <MetricCard
        href="/admin/pengajuan-mentor"
        icon={FileText}
        label="Antrean verifikasi"
        value={queue.total}
        note={`${count(queue.mentor)} mentor · ${count(queue.results)} hasil · ${count(queue.lomba)} lomba`}
      />
    </div>
  );
}

function MetricCard({
  href,
  icon: Icon,
  label,
  value,
  note,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  value: number;
  note: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col items-start gap-3 rounded-2xl border border-[#eadfe2] bg-white p-5 transition duration-200 hover:border-[#f5b8c6] hover:shadow-[0_8px_12px_rgba(153,26,61,0.12)]",
        FOCUS_RING,
      )}
    >
      <span className="flex size-10 items-center justify-center rounded-xl bg-[#fdf0f3] transition-colors group-hover:bg-[#fbdde4]">
        <Icon aria-hidden="true" className="size-6 text-[#9b1b3d]" strokeWidth={2} />
      </span>
      <span className="flex w-full flex-col gap-1">
        <span className="text-sm leading-5 text-[#5c4b50]">{label}</span>
        <span className="font-display text-[28px] leading-9 font-bold tracking-[-0.14px] text-[#1c1316]">{count(value)}</span>
        <span className="text-xs leading-4 font-medium text-[#7d6a70]">{note}</span>
      </span>
      <span className="flex items-center gap-1 text-sm leading-5 font-semibold text-[#5c4b50] transition-all group-hover:gap-2 group-hover:text-[#9b1b3d]">
        Lihat detail <span aria-hidden="true">→</span>
      </span>
    </Link>
  );
}

function OverviewSkeleton() {
  const block = "animate-pulse rounded-2xl border border-[#eadfe2] bg-white";
  return (
    <div role="status" aria-label="Memuat overview" className="flex w-full flex-col gap-5">
      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={cn(block, "flex h-[206px] flex-col gap-3 p-5")}>
            <span className="size-10 rounded-xl bg-[#fdf0f3]" />
            <span className="h-4 w-24 rounded bg-[#f4ecee]" />
            <span className="h-8 w-14 rounded bg-[#f4ecee]" />
            <span className="h-3 w-32 rounded bg-[#f4ecee]" />
          </div>
        ))}
      </div>
      <div className="grid w-full grid-cols-1 gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className={cn(block, "h-[354px]")} />
        <div className={cn(block, "h-[354px]")} />
      </div>
      <div className="grid w-full grid-cols-1 gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className={cn(block, "h-[493px]")} />
        <div className="flex flex-col gap-5">
          <div className={cn(block, "h-[323px]")} />
          <div className={cn(block, "h-[150px]")} />
        </div>
      </div>
      <span className="sr-only">Memuat overview...</span>
    </div>
  );
}

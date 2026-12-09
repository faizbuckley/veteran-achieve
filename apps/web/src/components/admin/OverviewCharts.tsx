"use client";

import { useId, useRef, useState, type MouseEvent } from "react";
import type { Overview } from "@/lib/admin";
import { cn } from "@/lib/utils";
import {
  CardHead,
  PANEL,
  count,
  dayMonth,
  dayNumber,
  growth,
  monthLong,
  monthShort,
  periodCopy,
} from "./OverviewParts";

const USERS_COLOR = "#9b1b3d";
const TEAMS_COLOR = "#f0a184";
// Urutan warna segmen donat dari Figma; kategori kelima dan seterusnya digabung ke "Lainnya".
const CATEGORY_COLORS = ["#9b1b3d", "#f0a184", "#ffc857", "#f5b8c6"];

// ---------- Tren pendaftaran ----------

interface Point {
  axis: string | null;
  title: string;
  users: number;
  teams: number;
}

function trendPoints(o: Overview): Point[] {
  const { unit, buckets } = o.trend;
  const last = buckets.length - 1;
  return buckets.map((b, i) => {
    const values = { users: b.users, teams: b.teams };
    if (unit === "month") return { axis: monthShort(b.start), title: monthLong(b.start), ...values };
    if (unit === "day") {
      return { axis: i === 0 || i === last ? dayMonth(b.start) : dayNumber(b.start), title: dayMonth(b.start), ...values };
    }
    // Mingguan: label sumbu hanya saat bulan berganti, supaya tidak berdesakan.
    const monthChanged = i === 0 || monthShort(buckets[i - 1].start) !== monthShort(b.start);
    return {
      axis: monthChanged ? monthShort(b.start) : null,
      title: i === last ? "Minggu ini" : `Minggu ${dayMonth(b.start)}`,
      ...values,
    };
  });
}

/** Langkah sumbu Y yang enak dibaca, misalnya 80 untuk puncak 214 (0, 80, 160, 240). */
function niceStep(raw: number) {
  if (raw <= 1) return 1;
  const exponent = 10 ** Math.floor(Math.log10(raw));
  const nice = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((n) => n * exponent >= raw) ?? 10;
  return Math.ceil(nice * exponent);
}

export function TrendCard({ overview }: { overview: Overview }) {
  const copy = periodCopy(overview);
  const { users, teams } = overview.trend;
  const legend = (current: number, previous: number) =>
    [`${count(current)} ${copy.scope}`, growth(current, previous)].filter(Boolean).join(" · ");

  return (
    <section className={cn(PANEL, "min-w-0 gap-4")}>
      <CardHead title="Tren pendaftaran" caption={copy.trendCaption} href="/admin/pengguna" linkLabel="Lihat pengguna" />
      <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
        <Legend color={USERS_COLOR} label="Pengguna baru" detail={legend(users.current, users.previous)} />
        <Legend color={TEAMS_COLOR} label="Tim baru" detail={legend(teams.current, teams.previous)} />
      </div>
      <TrendChart points={trendPoints(overview)} />
    </section>
  );
}

function Legend({ color, label, detail }: { color: string; label: string; detail: string }) {
  return (
    <div className="flex items-center gap-2">
      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span className="text-sm leading-5 font-semibold whitespace-nowrap text-[#1c1316]">{label}</span>
      <span className="text-xs leading-4 font-medium whitespace-nowrap text-[#5c4b50]">{detail}</span>
    </div>
  );
}

// Tinggi area plot dalam px, sama dengan Figma (garis dasar di y = 190, label bulan di bawahnya).
const PLOT_H = 190;

function TrendChart({ points }: { points: Point[] }) {
  const plotRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const gradientId = `tren-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const last = points.length - 1;
  const active = hovered ?? last;
  const step = niceStep(Math.max(0, ...points.flatMap((p) => [p.users, p.teams])) / 3);
  const top = step * 3;
  const x = (i: number) => (last === 0 ? 50 : (i / last) * 100);
  const y = (value: number) => PLOT_H - (value / top) * PLOT_H;
  const line = (key: "users" | "teams") => points.map((p, i) => `${i ? "L" : "M"}${x(i)} ${y(p[key])}`).join(" ");
  const area = `${line("users")} L${x(last)} ${PLOT_H} L${x(0)} ${PLOT_H} Z`;

  const point = points[active];
  const usersY = y(point.users);
  const right = x(active) > 50;

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = plotRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const ratio = (e.clientX - rect.left) / rect.width;
    setHovered(Math.min(last, Math.max(0, Math.round(ratio * last))));
  };

  return (
    <>
      <div className="relative h-[214px] w-full min-w-0" onMouseMove={onMove} onMouseLeave={() => setHovered(null)} aria-hidden="true">
        {[3, 2, 1, 0].map((n) => (
          <div key={n}>
            <div
              className={cn("absolute right-2 left-9 h-0 border-t border-[#eadfe2]", n > 0 && "border-dashed")}
              style={{ top: y(n * step) }}
            />
            <span className="absolute left-0 text-xs leading-4 font-medium text-[#7d6a70]" style={{ top: y(n * step) - 8 }}>
              {count(n * step)}
            </span>
          </div>
        ))}

        <div ref={plotRef} className="absolute top-0 right-5 left-12" style={{ height: PLOT_H }}>
          <svg className="absolute inset-0 size-full overflow-visible" viewBox={`0 0 100 ${PLOT_H}`} preserveAspectRatio="none">
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#9c1c3d" stopOpacity="0.16" />
                <stop offset="1" stopColor="#9c1c3d" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={area} fill={`url(#${gradientId})`} />
            <path d={line("teams")} {...stroke(TEAMS_COLOR)} />
            <path d={line("users")} {...stroke(USERS_COLOR)} />
          </svg>

          <div
            className="absolute w-0 border-l border-dashed border-[#f5b8c6]"
            style={{ left: `${x(active)}%`, top: usersY, height: PLOT_H - usersY }}
          />
          <Dot left={x(active)} top={usersY} color={USERS_COLOR} />
          <Dot left={x(active)} top={y(point.teams)} color={TEAMS_COLOR} />

          <div
            className="absolute z-10 flex flex-col gap-0.5 rounded-lg bg-[#1c1316] px-3 py-2 whitespace-nowrap"
            style={{
              left: `${x(active)}%`,
              top: usersY <= 110 ? usersY + 40 : usersY - 70,
              transform: right ? "translateX(calc(-100% - 12px))" : "translateX(12px)",
            }}
          >
            <span className="text-xs leading-4 font-medium text-[#fbf7f7]">{point.title}</span>
            <span className="text-sm leading-5 font-semibold text-white">
              {count(point.users)} pengguna · {count(point.teams)} tim
            </span>
          </div>

          {points.map((p, i) =>
            p.axis ? (
              <span
                key={i}
                className="absolute -translate-x-1/2 text-xs leading-4 font-medium whitespace-nowrap text-[#7d6a70]"
                style={{ left: `${x(i)}%`, top: PLOT_H + 6 }}
              >
                {p.axis}
              </span>
            ) : null,
          )}
        </div>
      </div>

      <table className="sr-only">
        <caption>Pengguna dan tim baru per periode</caption>
        <thead>
          <tr>
            <th scope="col">Periode</th>
            <th scope="col">Pengguna baru</th>
            <th scope="col">Tim baru</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.title}>
              <th scope="row">{p.title}</th>
              <td>{p.users}</td>
              <td>{p.teams}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

const stroke = (color: string) => ({
  fill: "none",
  stroke: color,
  strokeWidth: 2.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  vectorEffect: "non-scaling-stroke" as const,
});

function Dot({ left, top, color }: { left: number; top: number; color: string }) {
  return (
    <span
      className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-white"
      style={{ left: `${left}%`, top, borderColor: color }}
    />
  );
}

// ---------- Kategori lomba ----------

const RADIUS = 61.5;
const RING = 25;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function categorySlices(categories: Overview["categories"]) {
  const top = categories.length > CATEGORY_COLORS.length ? categories.slice(0, CATEGORY_COLORS.length - 1) : categories;
  const rest = categories.slice(top.length).reduce((sum, c) => sum + c.count, 0);
  const rows = rest > 0 ? [...top.map((c) => ({ name: c.name, count: c.count })), { name: "Lainnya", count: rest }] : top;
  return rows.map((row, i) => ({ ...row, color: CATEGORY_COLORS[i] }));
}

export function CategoryCard({ overview }: { overview: Overview }) {
  const slices = categorySlices(overview.categories);
  const total = slices.reduce((sum, s) => sum + s.count, 0);
  const gap = slices.length > 1 ? 1.5 : 0;
  const lengths = slices.map((slice) => (slice.count / total) * CIRCUMFERENCE);
  const offsets = lengths.map((_, i) => lengths.slice(0, i).reduce((sum, n) => sum + n, 0));

  return (
    <section className={cn(PANEL, "min-w-0 gap-4")}>
      <CardHead
        title="Kategori lomba"
        caption={total > 0 ? `Sebaran ${count(total)} lomba aktif` : "Belum ada lomba aktif"}
        href="/admin/lomba"
        linkLabel="Kelola lomba"
      />
      <div className="flex w-full flex-1 flex-wrap items-center justify-center gap-5">
        <div className="relative size-[148px] shrink-0">
          <svg viewBox="0 0 148 148" className="size-full -rotate-90" aria-hidden="true">
            <circle cx="74" cy="74" r={RADIUS} fill="none" stroke="#fbf7f7" strokeWidth={RING} />
            {slices.map((slice, i) => (
              <circle
                key={slice.name}
                cx="74"
                cy="74"
                r={RADIUS}
                fill="none"
                stroke={slice.color}
                strokeWidth={RING}
                strokeDasharray={`${Math.max(0, lengths[i] - gap)} ${CIRCUMFERENCE}`}
                strokeDashoffset={-offsets[i]}
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-2xl leading-8 font-bold tracking-[-0.12px] text-[#1c1316]">{count(total)}</span>
            <span className="text-xs leading-4 font-medium text-[#5c4b50]">lomba aktif</span>
          </div>
        </div>

        {total > 0 ? (
          <ul className="flex min-w-[150px] flex-1 flex-col gap-3">
            {slices.map((slice) => (
              <li key={slice.name} className="flex items-center gap-2 text-sm leading-5 text-[#1c1316]">
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} />
                <span className="min-w-0 flex-1 truncate">{slice.name}</span>
                <span className="shrink-0 font-semibold whitespace-nowrap">
                  {count(slice.count)} · {Math.round((slice.count / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="min-w-[150px] flex-1 text-sm leading-5 text-[#5c4b50]">
            Lomba yang tayang akan muncul di sini per kategori.
          </p>
        )}
      </div>
    </section>
  );
}

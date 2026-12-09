"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { formatDay, type Overview } from "@/lib/admin";
import { cn } from "@/lib/utils";
import { CardTitle, FOCUS_RING } from "./parts";

// ---------- Format tanggal (WIB) ----------

const fmt = (at: string | Date, options: Intl.DateTimeFormatOptions) =>
  new Date(at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", ...options });

/** "Des". */
export const monthShort = (at: string | Date) => fmt(at, { month: "short" });
/** "Desember". */
export const monthLong = (at: string | Date) => fmt(at, { month: "long" });
/** "8". */
export const dayNumber = (at: string | Date) => fmt(at, { day: "numeric" });
/** "8 Des". */
export const dayMonth = (at: string | Date) => fmt(at, { day: "numeric", month: "short" });
/** "Sen". */
export const weekdayShort = (at: string | Date) => fmt(at, { weekday: "short" });
/** "Selasa, 8 Desember 2026". */
export const fullDate = (at: string | Date) =>
  fmt(at, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
/** Kunci tanggal WIB untuk membandingkan hari, misalnya "08/12/2026". */
export const dateKey = (at: string | Date) => fmt(at, { day: "2-digit", month: "2-digit", year: "numeric" });
/** "09.00". */
export const clock = (at: string | Date) =>
  fmt(at, { hour: "2-digit", minute: "2-digit", hour12: false }).replace(":", ".");

const year = (at: string | Date) => fmt(at, { year: "numeric" });

/** "2–8 Des 2026", "9 Sep–8 Des 2026", atau "20 Des 2026–3 Jan 2027". */
export function formatRange(from: string | Date, to: string | Date) {
  if (year(from) !== year(to)) return `${formatDay(new Date(from).toISOString())}–${formatDay(new Date(to).toISOString())}`;
  if (monthShort(from) === monthShort(to)) return `${dayNumber(from)}–${dayMonth(to)} ${year(to)}`;
  return `${dayMonth(from)}–${dayMonth(to)} ${year(to)}`;
}

/** "Jul–Des 2026" atau "Agu 2026–Jan 2027". */
function formatMonthRange(from: string, to: string) {
  if (year(from) !== year(to)) return `${monthShort(from)} ${year(from)}–${monthShort(to)} ${year(to)}`;
  return `${monthShort(from)}–${monthShort(to)} ${year(to)}`;
}

const DAY_MS = 24 * 3_600_000;
const JAKARTA_MS = 7 * 3_600_000;
const jakartaDay = (at: string) => Math.floor((new Date(at).getTime() + JAKARTA_MS) / DAY_MS);

/** "Baru saja", "15 menit lalu", "2 jam lalu", "Kemarin", "3 hari lalu", lalu tanggal. */
export function relativeTime(at: string, now: string) {
  const minutes = Math.floor((new Date(now).getTime() - new Date(at).getTime()) / 60_000);
  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;
  const days = jakartaDay(now) - jakartaDay(at);
  if (days <= 0) return `${Math.floor(minutes / 60)} jam lalu`;
  if (days === 1) return "Kemarin";
  if (days < 7) return `${days} hari lalu`;
  return formatDay(at);
}

// ---------- Angka ----------

export const count = (value: number) => value.toLocaleString("id-ID");

/** "+22%", "−5%", atau null bila periode pembanding kosong. */
export function growth(current: number, previous: number) {
  if (previous === 0) return null;
  const pct = Math.round(((current - previous) / previous) * 100);
  return `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${Math.abs(pct)}%`;
}

/** "+2 dibanding November", "−1 dibanding minggu lalu", atau "Sama dengan November". */
export function delta(value: number, previous: number, compare: string) {
  const diff = value - previous;
  if (diff === 0) return `Sama dengan ${compare}`;
  return `${diff > 0 ? "+" : "−"}${count(Math.abs(diff))} dibanding ${compare}`;
}

// ---------- Teks per periode ----------

/** Semua teks yang bergantung pada periode, supaya kartu-kartu memakai istilah yang sama. */
export function periodCopy(o: Overview) {
  const stamp = `${clock(o.generatedAt)} WIB`;
  const buckets = o.trend.buckets;
  if (o.period === "7d") {
    return {
      dataLabel: `Data ${formatRange(o.window.from, o.generatedAt)}, ${stamp}.`,
      compare: "minggu lalu",
      scope: "dalam 7 hari",
      trendCaption: `Pengguna dan tim baru per hari, ${formatRange(o.window.from, o.generatedAt)}`,
      paymentTitle: "Pembayaran 7 hari",
    };
  }
  if (o.period === "3m") {
    return {
      dataLabel: `Data ${formatRange(o.window.from, o.generatedAt)}, ${stamp}.`,
      compare: "3 bulan sebelumnya",
      scope: "dalam 3 bulan",
      trendCaption: `Pengguna dan tim baru per minggu, ${formatRange(o.window.from, o.generatedAt)}`,
      paymentTitle: "Pembayaran 3 bulan",
    };
  }
  // Bulan sebelumnya: sehari sebelum awal bulan berjalan.
  const previousMonth = new Date(new Date(o.window.from).getTime() - DAY_MS);
  return {
    dataLabel: `Data per ${formatDay(o.generatedAt)}, ${stamp}.`,
    compare: monthLong(previousMonth),
    scope: `di ${monthLong(o.window.from)}`,
    trendCaption: `Pengguna dan tim baru per bulan, ${formatMonthRange(buckets[0].start, buckets[buckets.length - 1].start)}`,
    paymentTitle: `Pembayaran ${monthLong(o.window.from)}`,
  };
}

// ---------- Kartu ----------

export const PANEL = "flex flex-col rounded-2xl border border-[#eadfe2] bg-white p-5";

/** Kepala kartu Overview: judul, keterangan kecil, dan tautan teks di kanan. */
export function CardHead({
  title,
  caption,
  href,
  linkLabel,
}: {
  title: ReactNode;
  caption?: ReactNode;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="flex w-full flex-wrap items-start gap-x-4 gap-y-1">
      <div className="flex min-w-0 flex-1 basis-52 flex-col gap-0.5">
        <CardTitle>{title}</CardTitle>
        {caption && <p className="text-xs leading-4 font-medium text-[#5c4b50]">{caption}</p>}
      </div>
      <Link
        href={href}
        className={cn(
          "inline-flex h-9 shrink-0 items-center rounded-lg text-sm leading-5 font-semibold whitespace-nowrap text-[#7a1530] hover:underline",
          FOCUS_RING,
        )}
      >
        {linkLabel}
      </Link>
    </div>
  );
}

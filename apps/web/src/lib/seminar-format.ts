import { MODE_LABEL } from "@/lib/competition-format";
import type { Seminar, SeminarMode } from "@/lib/seminars";

const WEEK_MS = 7 * 86_400_000;

function format(iso: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", ...options }).format(
    new Date(iso),
  );
}

/** "09.00 WIB". */
export const formatTime = (iso: string) => `${format(iso, { hour: "2-digit", minute: "2-digit" })} WIB`;

/** "Sab 20 Des" untuk banner. */
export const formatDayDate = (iso: string) =>
  format(iso, { weekday: "short", day: "numeric", month: "short" }).replace(",", "");

/** "20 Des 2026" untuk kartu. */
export const formatCardDate = (iso: string) =>
  format(iso, { day: "numeric", month: "short", year: "numeric" });

/** "2026-12", dipakai sebagai nilai filter bulan. */
export const monthKey = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit" })
    .format(new Date(iso))
    .slice(0, 7);

/** "Desember 2026". */
export const monthLabel = (iso: string) => format(iso, { month: "long", year: "numeric" });

export function formatVenue({ mode, location }: Pick<Seminar, "mode" | "location">): string {
  return location ? `${MODE_LABEL[mode]} · ${location}` : MODE_LABEL[mode];
}

export const isThisWeek = (iso: string, now: number) => Date.parse(iso) - now <= WEEK_MS;

export interface SeminarFilters {
  query: string;
  month?: string;
  mode?: SeminarMode;
}

export function filterSeminars(seminars: Seminar[], { query, month, mode }: SeminarFilters): Seminar[] {
  const q = query.trim().toLowerCase();
  return seminars.filter(
    (seminar) =>
      (!q || `${seminar.title}\n${seminar.organizer}`.toLowerCase().includes(q)) &&
      (!month || monthKey(seminar.startsAt) === month) &&
      (!mode || seminar.mode === mode),
  );
}

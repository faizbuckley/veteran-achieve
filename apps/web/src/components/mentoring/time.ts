// Semua waktu sesi tampil dalam WIB (Asia/Jakarta), apa pun zona waktu perangkat.
const TZ = "Asia/Jakarta";

/** Kunci hari "2026-12-12" dalam WIB, untuk mengelompokkan slot per tanggal. */
export const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ });

/** "Kam, 12 Des" */
export function dayLabel(iso: string) {
  const d = new Date(iso);
  const day = d.toLocaleDateString("id-ID", { weekday: "short", timeZone: TZ });
  const dm = d.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: TZ });
  return `${day}, ${dm}`;
}

/** "19.00" */
export const timeLabel = (iso: string) =>
  new Date(iso)
    .toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ })
    .replace(":", ".");

/** "Kam, 12 Des 2026" */
export function dateLabel(iso: string) {
  const year = new Date(iso).toLocaleDateString("id-ID", { year: "numeric", timeZone: TZ });
  return `${dayLabel(iso)} ${year}`;
}

/** "Kam, 12 Des 2026 · 19.00 WIB" */
export const startLabel = (iso: string) => `${dateLabel(iso)} · ${timeLabel(iso)} WIB`;

/** "Kam, 12 Des 2026 · 19.00–20.00 WIB" */
export const rangeLabel = (slot: { startsAt: string; endsAt: string }) =>
  `${dateLabel(slot.startsAt)} · ${timeLabel(slot.startsAt)}–${timeLabel(slot.endsAt)} WIB`;

/** "12 Des 2026, 19.00 WIB" untuk batas waktu. */
export const deadlineLabel = (iso: string) =>
  `${new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: TZ })}, ${timeLabel(iso)} WIB`;

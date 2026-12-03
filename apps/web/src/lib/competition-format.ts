// Fungsi murni untuk status, label, pencarian, dan filter lomba.
import type {
  Competition,
  CompetitionLevel,
  CompetitionMode,
  CompetitionRegion,
  ParticipantType,
} from "@/data/competitions";

const DAY_MS = 86_400_000;
/** Sisa hari sampai deadline yang dianggap "Segera ditutup". */
const CLOSING_SOON_DAYS = 7;

export type CompetitionStatus = "upcoming" | "open" | "closing" | "closed";

export const STATUS_LABEL: Record<CompetitionStatus, string> = {
  open: "Pendaftaran dibuka",
  closing: "Segera ditutup",
  upcoming: "Segera dibuka",
  closed: "Pendaftaran ditutup",
};

export const LEVEL_LABEL: Record<CompetitionLevel, string> = {
  KAMPUS: "Kampus",
  REGIONAL: "Regional",
  NASIONAL: "Nasional",
  INTERNASIONAL: "Internasional",
};

export const MODE_LABEL: Record<CompetitionMode, string> = {
  ONLINE: "Online",
  OFFLINE: "Offline",
  HYBRID: "Hybrid",
};

export const REGION_LABEL: Record<CompetitionRegion, string> = {
  JABODETABEK: "Jabodetabek",
  JAWA: "Jawa",
  LUAR_JAWA: "Luar Jawa",
};

export const PARTICIPANT_LABEL: Record<ParticipantType, string> = {
  TIM: "Tim",
  INDIVIDU: "Individu",
};

export function getStatus(competition: Competition, now: number): CompetitionStatus {
  const deadline = Date.parse(competition.deadline);
  if (now > deadline) return "closed";
  if (competition.registrationOpenAt && now < Date.parse(competition.registrationOpenAt)) {
    return "upcoming";
  }
  return deadline - now <= CLOSING_SOON_DAYS * DAY_MS ? "closing" : "open";
}

function formatDate(iso: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", ...options }).format(
    new Date(iso),
  );
}

export const formatLongDate = (iso: string) =>
  formatDate(iso, { day: "numeric", month: "long", year: "numeric" });

export const formatShortDate = (iso: string) =>
  formatDate(iso, { day: "numeric", month: "short" });

export function formatDeadline(iso: string): string {
  const time = formatDate(iso, { hour: "2-digit", minute: "2-digit" });
  return `${formatLongDate(iso)} · ${time} WIB`;
}

/** "1–14 Des 2026" atau "28 Nov–16 Des 2026". */
export function formatPeriod(start: string | null, end: string): string {
  const full: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };
  const endLabel = formatDate(end, full);
  if (!start) return `Tutup ${endLabel}`;

  const sameYear = formatDate(start, { year: "numeric" }) === formatDate(end, { year: "numeric" });
  if (!sameYear) return `${formatDate(start, full)}–${endLabel}`;

  const sameMonth = formatDate(start, { month: "numeric" }) === formatDate(end, { month: "numeric" });
  const startLabel = sameMonth ? formatDate(start, { day: "numeric" }) : formatShortDate(start);
  return `${startLabel}–${endLabel}`;
}

export const formatRupiah = (value: number) => `Rp${value.toLocaleString("id-ID")}`;

export const formatFee = (fee: number) => (fee <= 0 ? "Gratis" : formatRupiah(fee));

/** "Hadiah Rp8 juta" untuk kartu; nilai di bawah sejuta ditulis penuh. */
export function formatPrizeShort(prize: number): string {
  if (prize < 1_000_000) return `Hadiah ${formatRupiah(prize)}`;
  return `Hadiah Rp${(prize / 1_000_000).toLocaleString("id-ID")} juta`;
}

export function formatTeam(entry: {
  tipePeserta: ParticipantType;
  teamSizeMin: number | null;
  teamSizeMax: number | null;
}): string {
  const { tipePeserta, teamSizeMin: min, teamSizeMax: max } = entry;
  if (tipePeserta === "INDIVIDU") return "Individu";
  if (!max) return "Tim";
  return !min || min === max ? `Tim ${max}` : `Tim ${min}–${max}`;
}

export function formatPlace(competition: Competition): string {
  const mode = MODE_LABEL[competition.mode];
  if (competition.mode === "ONLINE") return mode;
  const place =
    competition.location ?? (competition.region ? REGION_LABEL[competition.region] : null);
  return place ? `${mode} · ${place}` : mode;
}

export interface CompetitionFilters {
  status?: CompetitionStatus;
  category?: string;
  tingkat?: CompetitionLevel;
  fee?: "free" | "paid";
  mode?: CompetitionMode;
  region?: CompetitionRegion;
  tipePeserta?: ParticipantType;
  deadlineDays?: "7" | "30";
  sort?: "deadline" | "newest";
}

export function filterCompetitions(
  competitions: Competition[],
  query: string,
  filters: CompetitionFilters,
  now: number,
): Competition[] {
  const q = query.trim().toLowerCase();

  const matches = competitions.filter((c) => {
    if (q && !`${c.title}\n${c.organizer}`.toLowerCase().includes(q)) return false;
    if (filters.status && getStatus(c, now) !== filters.status) return false;
    if (filters.category && c.category?.name !== filters.category) return false;
    if (filters.tingkat && c.tingkat !== filters.tingkat) return false;
    if (filters.fee && (c.fee <= 0) !== (filters.fee === "free")) return false;
    if (filters.mode && c.mode !== filters.mode) return false;
    if (filters.region && c.region !== filters.region) return false;
    if (filters.tipePeserta && c.tipePeserta !== filters.tipePeserta) return false;
    if (filters.deadlineDays) {
      const left = Date.parse(c.deadline) - now;
      if (left < 0 || left > Number(filters.deadlineDays) * DAY_MS) return false;
    }
    return true;
  });

  if (filters.sort === "newest") {
    return matches.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  }
  // Deadline terdekat; lomba yang sudah ditutup selalu di bawah.
  return matches.sort((a, b) => {
    const aClosed = getStatus(a, now) === "closed";
    const bClosed = getStatus(b, now) === "closed";
    if (aClosed !== bClosed) return aClosed ? 1 : -1;
    return Date.parse(a.deadline) - Date.parse(b.deadline);
  });
}

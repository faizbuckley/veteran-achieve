// Turunan tampilan halaman Lomba Saya dari data tim dan laporannya.
import { getLobby, getMyCompetitions, getMyLobbies, type MyCompetition, type TeamReport } from "@/lib/lobbies";
import { RANK_LABEL } from "@/lib/profile-format";

const DAY_MS = 86_400_000;

/** Daftar lomba beserta detail timnya, ditambah tim yang belum terkunci. */
export async function loadMyCompetitions() {
  const [competitions, lobbies] = await Promise.all([
    getMyCompetitions(),
    getMyLobbies().catch(() => null),
  ]);
  // Anggota dan peran hanya ada di detail lobby. Bila gagal, kartu tetap tampil tanpa tim.
  const teams = await Promise.all(
    competitions.map((item) => getLobby(item.lobby.id).catch(() => null)),
  );
  return {
    competitions: competitions.map((item, i) => ({ ...item, team: teams[i] })),
    /** `null` bila daftar lobby gagal dimuat. */
    forming: lobbies?.filter((lobby) => lobby.status !== "LOCKED") ?? null,
  };
}

export type CompetitionWithTeam = Awaited<ReturnType<typeof loadMyCompetitions>>["competitions"][number];

// API mengurutkan laporan dari yang terlama, jadi yang terakhir adalah yang terbaru.
const latest = (reports: TeamReport[], kind: TeamReport["kind"]) =>
  reports.filter((report) => report.kind === kind).at(-1);

export function progressOf({ reports }: MyCompetition) {
  const registered = latest(reports, "REGISTERED");
  const stage = latest(reports, "STAGE");
  const result = latest(reports, "RESULT");
  const rank = result?.rank ? RANK_LABEL[result.rank] : "Hasil akhir";

  const resultText = !result
    ? "Belum dilaporkan"
    : result.status === "APPROVED"
      ? rank
      : result.status === "PENDING"
        ? "Menunggu verifikasi"
        : "Ditolak";

  const badge =
    result?.status === "APPROVED"
      ? `${rank} · Terverifikasi`
      : result?.status === "PENDING"
        ? "Menunggu verifikasi"
        : result
          ? "Laporan ditolak"
          : registered
            ? "Sudah daftar"
            : "Tim terbentuk";

  return {
    badge,
    stages: [
      { label: "Tim terbentuk", value: "Selesai" },
      { label: "Pendaftaran", value: registered ? "Sudah dilaporkan" : "Belum dilaporkan" },
      { label: "Tahap seleksi", value: stage?.stageName ? `Lolos ${stage.stageName}` : "Opsional" },
      { label: "Hasil akhir", value: resultText },
    ],
    canRegister: !registered,
    // Server menolak laporan hasil kedua selama yang pertama menunggu atau sudah disetujui.
    canReportResult: !result || result.status === "REJECTED",
    awaitingReview: result?.status === "PENDING",
    rejection: result?.status === "REJECTED" ? result.reviewNote : null,
  };
}

/** Selisih hari kalender (WIB); 0 = hari ini. */
export function daysUntil(iso: string, now: number): number {
  const day = (time: number) =>
    Date.parse(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(time)));
  return Math.round((day(Date.parse(iso)) - day(now)) / DAY_MS);
}

export interface NextEvent {
  competition: CompetitionWithTeam;
  date: string;
  label: "Pendaftaran ditutup" | "Pengumuman";
}

/** Tenggat terdekat di antara lomba yang masih berjalan. */
export function nextEvent(competitions: CompetitionWithTeam[], now: number): NextEvent | null {
  const events = competitions
    .filter((c) => c.tab === "BERJALAN")
    .flatMap<NextEvent>((competition) => {
      const { deadline, announcementAt } = competition.kegiatan;
      if (deadline && Date.parse(deadline) > now) {
        return [{ competition, date: deadline, label: "Pendaftaran ditutup" }];
      }
      if (announcementAt && Date.parse(announcementAt) > now) {
        return [{ competition, date: announcementAt, label: "Pengumuman" }];
      }
      return [];
    });
  return events.sort((a, b) => Date.parse(a.date) - Date.parse(b.date))[0] ?? null;
}

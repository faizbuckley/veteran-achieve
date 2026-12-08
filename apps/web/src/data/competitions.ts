// Bentuk data lomba. Nama kolom mengikuti respons API (docs/api.md, GET /kegiatan).

export type CompetitionMode = "ONLINE" | "OFFLINE" | "HYBRID";
export type CompetitionLevel = "KAMPUS" | "REGIONAL" | "NASIONAL" | "INTERNASIONAL";
export type ParticipantType = "INDIVIDU" | "TIM";
export type CompetitionRegion = "JABODETABEK" | "JAWA" | "LUAR_JAWA";

export interface CompetitionCategory {
  id: number;
  name: string;
}

/** Cabang lomba (FR-79), dari `tracks` di respons API. Kolom kosong diisi dari lomba induk. */
export interface CompetitionBranch {
  id: string;
  name: string;
  mode: CompetitionMode;
  tipePeserta: ParticipantType;
  teamSizeMin: number | null;
  teamSizeMax: number | null;
  deadline: string;
  fee: number;
  prizePool: number | null;
}

export interface Competition {
  id: string;
  /** Dipakai di URL. Backend belum punya slug, jadi isinya sama dengan `id`. */
  slug: string;
  title: string;
  organizer: string;
  category: CompetitionCategory | null;
  tingkat: CompetitionLevel;
  mode: CompetitionMode;
  region: CompetitionRegion | null;
  location: string | null;
  tipePeserta: ParticipantType;
  teamSizeMin: number | null;
  teamSizeMax: number | null;
  fee: number;
  prizePool: number | null;
  posterUrl: string | null;
  registrationOpenAt: string | null;
  deadline: string;

  createdAt: string;
  description: string;

  // Kolom di bawah ini belum ada di backend.
  participantCount?: number;
  featured?: boolean;
  branches?: CompetitionBranch[];
}

export interface CompetitionTimelineItem {
  label: string;
  date: string;
}

export interface CompetitionDetail extends Competition {
  /** Satu syarat per baris. */
  requirements: string;
  timeline: CompetitionTimelineItem[];
  announcementAt: string | null;
  guidebookUrl: string | null;
  registerUrl: string;
  /** Belum ada di backend. */
  benefits?: string[];
}

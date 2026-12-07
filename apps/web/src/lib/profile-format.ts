import type { ProfileBase, ProfileEntry, ResultRank } from "@/lib/profile";

export const RANK_LABEL: Record<ResultRank, string> = {
  JUARA_1: "Juara 1",
  JUARA_2: "Juara 2",
  JUARA_3: "Juara 3",
  HARAPAN: "Juara Harapan",
  FINALIS: "Finalis",
  PESERTA: "Peserta",
};

export function initials(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  return letters || "U";
}

export function academicLine({ studyProgram, faculty, angkatan }: ProfileBase): string {
  return [
    studyProgram && `${studyProgram.level} ${studyProgram.name}`,
    faculty?.name,
    angkatan && `Angkatan ${angkatan}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Kolom Json di database, jadi bentuknya diperiksa sebelum dipakai. */
export function entryList(value: ProfileEntry[] | null | undefined): ProfileEntry[] {
  return Array.isArray(value) ? value.filter((entry) => typeof entry?.title === "string") : [];
}

/** Hanya tautan http(s) yang boleh dibuka; selain itu `null`. */
export function safeUrl(url: string | null | undefined): string | null {
  return url && /^https?:\/\//i.test(url) ? url : null;
}

export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
}

// API tidak mengirim persentase kelengkapan, jadi dihitung dari kolom yang terisi.
export function profileCompleteness(profile: ProfileBase): { percent: number; missing: string[] } {
  const skill = profile.skillProfile;
  const parts = [
    { label: "data akademik", weight: 30, done: Boolean(profile.faculty && profile.angkatan) },
    { label: "role utama", weight: 20, done: Boolean(skill?.mainRole) },
    { label: "keahlian", weight: 20, done: Boolean(skill?.skills?.length) },
    { label: "proyek", weight: 15, done: entryList(skill?.projects).length > 0 },
    {
      label: "dokumen",
      weight: 15,
      done: Boolean(skill?.portfolio) || entryList(skill?.certificates).length > 0,
    },
  ];
  return {
    percent: parts.reduce((sum, part) => sum + (part.done ? part.weight : 0), 0),
    missing: parts.filter((part) => !part.done).map((part) => part.label),
  };
}

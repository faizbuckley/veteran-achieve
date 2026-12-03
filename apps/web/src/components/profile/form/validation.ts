// Aturan isian form profil. Batasnya mengikuti apps/api/src/schemas/profile.ts.
import type { Me, ProfileEntry, ProfileInput } from "@/lib/profile";
import { entryList } from "@/lib/profile-format";

export interface FormValues {
  facultyId: string;
  studyProgramId: string;
  angkatan: string;
  mainRole: string;
  skills: string[];
  interests: string[];
  projects: ProfileEntry[];
  certificates: ProfileEntry[];
  portfolio: string;
}

export type FieldName = keyof FormValues;
export type FormErrors = Partial<Record<FieldName, string>>;

export function toFormValues(me: Me): FormValues {
  const skill = me.skillProfile;
  return {
    facultyId: String(me.faculty?.id ?? ""),
    studyProgramId: String(me.studyProgram?.id ?? ""),
    angkatan: String(me.angkatan ?? ""),
    mainRole: skill?.mainRole ?? "",
    skills: skill?.skills ?? [],
    interests: skill?.interests ?? [],
    projects: entryList(skill?.projects),
    certificates: entryList(skill?.certificates),
    portfolio: skill?.portfolio ?? "",
  };
}

/** Menambah https:// bila skemanya tidak ditulis; kosong menjadi `null`. */
export function normalizeUrl(value: string): string | null {
  const url = value.trim();
  if (!url) return null;
  return /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
}

function urlError(value: string): string | undefined {
  const url = normalizeUrl(value);
  if (url === null) return undefined;
  try {
    const { protocol, hostname } = new URL(url);
    if (/^https?:$/.test(protocol) && hostname.includes(".")) return undefined;
  } catch {
    // jatuh ke pesan di bawah
  }
  return "Tulis alamat web yang benar, mis. https://contoh.com";
}

export function checkEntry(title: string, url: string) {
  return {
    title: title.trim().length < 2 ? "Minimal 2 karakter" : undefined,
    url: urlError(url),
  };
}

export function validate(values: FormValues, hasFaculties: boolean): FormErrors {
  const errors: FormErrors = {};
  if (hasFaculties && !values.facultyId) errors.facultyId = "Pilih fakultasmu.";
  if (hasFaculties && !values.studyProgramId) errors.studyProgramId = "Pilih program studimu.";
  if (!values.angkatan) errors.angkatan = "Pilih angkatanmu.";
  if (!values.mainRole) errors.mainRole = "Pilih satu role utama untuk melanjutkan.";
  const portfolio = urlError(values.portfolio);
  if (portfolio) errors.portfolio = portfolio;
  return errors;
}

/** Hanya kolom yang berubah, sesuai kontrak PATCH /me/profile. */
export function changedFields(before: FormValues, after: FormValues): ProfileInput {
  const changed = (key: FieldName) => JSON.stringify(before[key]) !== JSON.stringify(after[key]);
  const id = (value: string) => (value ? Number(value) : null);
  const input: ProfileInput = {};

  if (changed("facultyId") || changed("studyProgramId")) {
    input.facultyId = id(after.facultyId);
    input.studyProgramId = id(after.studyProgramId);
  }
  if (changed("angkatan")) input.angkatan = id(after.angkatan);
  if (changed("mainRole")) input.mainRole = after.mainRole;
  if (changed("skills")) input.skills = after.skills;
  if (changed("interests")) input.interests = after.interests;
  if (changed("projects")) input.projects = after.projects;
  if (changed("certificates")) input.certificates = after.certificates;
  if (changed("portfolio")) input.portfolio = normalizeUrl(after.portfolio);
  return input;
}

/** Kunci dari server seperti "projects.0.url" dikumpulkan ke bagiannya. */
export function serverErrors(fields: Record<string, string>, values: FormValues): FormErrors {
  const errors: FormErrors = {};
  for (const [key, message] of Object.entries(fields)) {
    const name = key.split(".")[0];
    if (name in values) errors[name as FieldName] ??= message;
  }
  return errors;
}

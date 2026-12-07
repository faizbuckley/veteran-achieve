// Pintu data halaman profil. Tipenya mengikuti backend; kalau salah satu berubah, ubah juga di sini:
//   apps/api/src/services/profile.ts  (bentuk respons getMe dan getPublicProfile)
//   apps/api/src/schemas/profile.ts   (body PATCH /me/profile dan batas isiannya)
//   apps/api/src/routes/me.ts         (daftar endpoint /me)
// Tidak diimpor langsung karena apps/web tidak memasang Prisma maupun zod.

export interface ProfileEntry {
  title: string;
  url: string | null;
}

export interface SkillProfile {
  mainRole: string;
  skills: string[];
  specialties: string[];
  interests: string[];
  projects: ProfileEntry[];
  certificates: ProfileEntry[];
  portfolio: string | null;
  history: string | null;
  updatedAt: string;
}

export interface ProfileBase {
  id: string;
  name: string;
  avatarUrl: string | null;
  angkatan: number | null;
  campus: { id: number; name: string } | null;
  faculty: { id: number; name: string; code: string | null } | null;
  studyProgram: { id: number; name: string; level: string } | null;
  skillProfile: SkillProfile | null;
}

export interface Me extends ProfileBase {
  email: string;
  roles: string[];
  usage: { bookmarks: number };
  profileComplete: boolean;
  plan: {
    code: string;
    name: string;
    maxBookmarks: number | null;
    maxActiveLobbies: number | null;
    sessionsPerPeriod: number;
    endsAt: string | null;
  };
}

export type ResultRank = "JUARA_1" | "JUARA_2" | "JUARA_3" | "HARAPAN" | "FINALIS" | "PESERTA";

export interface Achievement {
  id: string;
  rank: ResultRank | null;
  approvedAt: string | null;
  kegiatan: { id: string; title: string };
}

export interface PublicProfile extends ProfileBase {
  achievements: Achievement[];
}

export interface Faculty {
  id: number;
  name: string;
  code: string | null;
  programs: { id: number; name: string; level: string }[];
}

/** Body PATCH /me/profile: kirim hanya kolom yang diubah. */
export interface ProfileInput {
  facultyId?: number | null;
  studyProgramId?: number | null;
  angkatan?: number | null;
  mainRole?: string;
  skills?: string[];
  specialties?: string[];
  interests?: string[];
  projects?: ProfileEntry[];
  certificates?: ProfileEntry[];
  portfolio?: string | null;
  history?: string | null;
}

export const ANGKATAN_MIN = 2023;
export const ANGKATAN_MAX = 2026;
export const MAX_ENTRIES = 10;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    credentials: "include",
    cache: "no-store",
    ...init,
  });
  if (response.status === 204) return undefined as T;

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      body?.error?.message ?? `Permintaan gagal (${response.status})`,
      body?.error?.fields,
    );
  }
  if (body?.data === undefined) throw new ApiError(response.status, "Format respons tidak dikenal");
  return body.data as T;
}

export const getMe = () => request<Me>("/me");

export const updateProfile = (input: ProfileInput) =>
  request<Me>("/me/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

export const deleteAccount = () => request<void>("/me", { method: "DELETE" });

export const getFaculties = () => request<Faculty[]>("/master/faculties");

/** `null` bila pengguna tidak ada. */
export async function getPublicProfile(id: string): Promise<PublicProfile | null> {
  try {
    return await request<PublicProfile>(`/users/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** Jumlah laporan hasil akhir yang belum diverifikasi admin (dari GET /me/competitions). */
async function getPendingResultCount(): Promise<number> {
  const rows = await request<{ reports: { kind: string; status: string }[] }[]>("/me/competitions");
  return rows
    .flatMap((row) => row.reports)
    .filter((report) => report.kind === "RESULT" && report.status === "PENDING").length;
}

export interface MyProfile {
  me: Me;
  /** `null` bila daftar prestasi gagal dimuat; halaman tetap tampil. */
  achievements: Achievement[] | null;
  pendingResults: number;
}

// GET /me tidak memuat prestasi, jadi diambil dari profil publik milik sendiri.
export async function getMyProfile(): Promise<MyProfile> {
  const me = await getMe();
  const [achievements, pendingResults] = await Promise.all([
    getPublicProfile(me.id).then(
      (profile) => profile?.achievements ?? null,
      () => null,
    ),
    getPendingResultCount().catch(() => 0),
  ]);
  return { me, achievements, pendingResults };
}

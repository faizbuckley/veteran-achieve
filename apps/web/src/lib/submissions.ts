// Pengajuan lomba dari publik (FR-78): kiriman form, konfirmasi email, dan ajukan ulang.
// Langsung ke API lewat /api (docs/api.md, bagian Pengajuan lomba). Tanpa login.

export type SubmissionMode = "ONLINE" | "OFFLINE" | "HYBRID";
export type SubmissionRegion = "JABODETABEK" | "JAWA" | "LUAR_JAWA";
export type SubmissionTingkat = "KAMPUS" | "REGIONAL" | "NASIONAL" | "INTERNASIONAL";

/** Data draf ajukan ulang, dari GET /submissions/resubmit/:token. Poster tidak ikut, hanya `hasPoster`. */
export interface ResubmitDraft {
  firstName: string;
  lastName: string;
  company: string;
  organization: string | null;
  workEmail: string;
  phone: string;
  title: string;
  organizer: string;
  tingkat: SubmissionTingkat;
  description: string;
  registrationOpenAt: string;
  announcementAt: string;
  timeline: { label: string; date: string }[];
  instagramUrl: string | null;
  hasPoster: boolean;
  tracks: {
    name: string;
    category: string | null;
    description: string;
    requirements: string;
    minMembers: number;
    maxMembers: number;
    slotTim: number | null;
    fee: number;
    prizePool: number | null;
    mode: SubmissionMode;
    region: SubmissionRegion | null;
    deadline: string;
    registerUrl: string;
    guidebookUrl: string | null;
  }[];
}

export type ConfirmResult = { id: string; status: "MENUNGGU_KONFIRMASI_EMAIL" | "MENUNGGU" | "DISETUJUI" | "DITOLAK" };

/** Error dengan pesan per kolom dari server (format `{ error: { code, message, fields } }`). */
export class SubmissionApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: { method?: "GET" | "POST"; body?: FormData }): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: init?.method ?? "GET",
    credentials: "include",
    cache: "no-store",
    body: init?.body,
  });
  const json = await response.json().catch(() => null);
  if (!response.ok || !json) {
    const error = json?.error;
    const detail = error?.fields ? Object.values(error.fields).join(" ") : "";
    throw new SubmissionApiError(
      detail || error?.message || `Gagal menghubungi server (${response.status})`,
      response.status,
      error?.code,
      error?.fields ?? {},
    );
  }
  return json as T;
}

/** Kiriman baru. `form` berisi field `data` (JSON), `captchaToken`, dan `poster` (opsional). */
export const createSubmission = async (form: FormData) =>
  (await request<{ data: { id: string; status: ConfirmResult["status"] } }>("/submissions", { method: "POST", body: form })).data;

/** Tautan di email konfirmasi. Dipanggil ulang aman: tautan yang sudah dipakai tetap dijawab. */
export const confirmSubmission = async (token: string) =>
  (await request<{ data: ConfirmResult }>(`/submissions/confirm/${encodeURIComponent(token)}`)).data;

export const getResubmitDraft = async (token: string) =>
  (await request<{ data: ResubmitDraft }>(`/submissions/resubmit/${encodeURIComponent(token)}`)).data;

/** Ajukan ulang dari tautan penolakan. Poster lama dipakai bila tidak diunggah ulang. */
export const resubmitSubmission = async (token: string, form: FormData) =>
  (
    await request<{ data: { id: string; status: ConfirmResult["status"] } }>(
      `/submissions/resubmit/${encodeURIComponent(token)}`,
      { method: "POST", body: form },
    )
  ).data;

export const POSTER_MAX_BYTES = 2 * 1024 * 1024;
export const POSTER_TYPES = ["image/jpeg", "image/png"] as const;

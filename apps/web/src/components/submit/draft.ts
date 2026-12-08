// Isian form pengajuan lomba dalam bentuk teks, dan konversinya ke bentuk yang dikirim API.
// Aturan isi ada di server (apps/api/src/schemas/submission.ts); di sini hanya bentuk datanya.
import type { ResubmitDraft, SubmissionMode, SubmissionRegion, SubmissionTingkat } from "@/lib/submissions";

export interface TrackDraft {
  name: string;
  category: string;
  description: string;
  requirements: string;
  minMembers: string;
  maxMembers: string;
  fee: string;
  prizePool: string;
  mode: SubmissionMode | "";
  region: SubmissionRegion | "";
  /** YYYY-MM-DD, waktu Jakarta. Dikirim sebagai 23.59 WIB. */
  deadline: string;
  registerUrl: string;
  guidebookUrl: string;
}

export interface SubmissionDraft {
  firstName: string;
  lastName: string;
  company: string;
  organization: string;
  workEmail: string;
  phone: string;
  title: string;
  organizer: string;
  tingkat: SubmissionTingkat | "";
  description: string;
  /** YYYY-MM-DD. Dikirim sebagai 00.00 WIB. */
  registrationOpenAt: string;
  /** YYYY-MM-DD. Dikirim sebagai 12.00 WIB. */
  announcementAt: string;
  timeline: { label: string; date: string }[];
  instagramUrl: string;
  tracks: TrackDraft[];
}

/** Kolom identitas, dipakai untuk memilih langkah saat server menolak isian. */
export const IDENTITY_KEYS = ["firstName", "lastName", "company", "organization", "workEmail", "phone"] as const;

export const emptyTrack = (): TrackDraft => ({
  name: "",
  category: "",
  description: "",
  requirements: "",
  minMembers: "2",
  maxMembers: "4",
  fee: "0",
  prizePool: "",
  mode: "ONLINE",
  region: "",
  deadline: "",
  registerUrl: "",
  guidebookUrl: "",
});

export const emptyDraft = (): SubmissionDraft => ({
  firstName: "",
  lastName: "",
  company: "",
  organization: "",
  workEmail: "",
  phone: "",
  title: "",
  organizer: "",
  tingkat: "",
  description: "",
  registrationOpenAt: "",
  announcementAt: "",
  timeline: [],
  instagramUrl: "",
  tracks: [emptyTrack()],
});

const digits = (value: string) => value.replace(/\D/g, "");
const orNull = (value: string) => (value.trim() === "" ? null : value.trim());
/** Kosong dikirim sebagai undefined supaya server menjawab "Wajib diisi", bukan 0. */
const int = (value: string) => (value.trim() === "" ? undefined : Number(digits(value)));
const wib = (date: string, time: string) => (date ? `${date}T${time}:00+07:00` : "");

function toTrackPayload(track: TrackDraft) {
  return {
    name: track.name.trim(),
    category: orNull(track.category),
    description: track.description.trim(),
    requirements: track.requirements.trim(),
    minMembers: int(track.minMembers),
    maxMembers: int(track.maxMembers),
    fee: int(track.fee) ?? 0,
    prizePool: int(track.prizePool) ?? null,
    mode: track.mode || undefined,
    region: track.mode === "ONLINE" ? null : track.region || null,
    deadline: wib(track.deadline, "23:59"),
    registerUrl: track.registerUrl.trim(),
    guidebookUrl: orNull(track.guidebookUrl),
  };
}

/** Bentuk JSON untuk field `data`. */
export function toPayload(draft: SubmissionDraft) {
  return {
    firstName: draft.firstName.trim(),
    lastName: draft.lastName.trim(),
    company: draft.company.trim(),
    organization: orNull(draft.organization),
    workEmail: draft.workEmail.trim(),
    phone: draft.phone.trim(),
    title: draft.title.trim(),
    organizer: draft.organizer.trim(),
    tingkat: draft.tingkat || undefined,
    description: draft.description.trim(),
    registrationOpenAt: wib(draft.registrationOpenAt, "00:00"),
    announcementAt: wib(draft.announcementAt, "12:00"),
    timeline: draft.timeline
      .filter((row) => row.label.trim() !== "" || row.date !== "")
      .map((row) => ({ label: row.label.trim(), date: row.date })),
    instagramUrl: orNull(draft.instagramUrl),
    tracks: draft.tracks.map(toTrackPayload),
  };
}

/** ISO dari server -> YYYY-MM-DD waktu Jakarta, sama dengan form admin. */
const toDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

/** Data lama untuk form ajukan ulang. Poster tidak ikut dan harus diunggah lagi bila ingin diganti. */
export function fromResubmit(draft: ResubmitDraft): SubmissionDraft {
  return {
    firstName: draft.firstName,
    lastName: draft.lastName,
    company: draft.company,
    organization: draft.organization ?? "",
    workEmail: draft.workEmail,
    phone: draft.phone,
    title: draft.title,
    organizer: draft.organizer,
    tingkat: draft.tingkat,
    description: draft.description,
    registrationOpenAt: toDay(draft.registrationOpenAt),
    announcementAt: toDay(draft.announcementAt),
    timeline: draft.timeline.map((row) => ({ label: row.label, date: toDay(row.date) })),
    instagramUrl: draft.instagramUrl ?? "",
    tracks: draft.tracks.map((t) => ({
      name: t.name,
      category: t.category ?? "",
      description: t.description,
      requirements: t.requirements,
      minMembers: String(t.minMembers),
      maxMembers: String(t.maxMembers),
      fee: String(t.fee),
      prizePool: t.prizePool != null ? String(t.prizePool) : "",
      mode: t.mode,
      region: t.region ?? "",
      deadline: toDay(t.deadline),
      registerUrl: t.registerUrl,
      guidebookUrl: t.guidebookUrl ?? "",
    })),
  };
}

"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { GHOST_BUTTON, OUTLINE_BUTTON, PRIMARY_BUTTON } from "@/components/admin/parts";
import {
  createSubmission,
  POSTER_MAX_BYTES,
  POSTER_TYPES,
  resubmitSubmission,
  SubmissionApiError,
} from "@/lib/submissions";
import {
  emptyDraft,
  emptyTrack,
  IDENTITY_KEYS,
  toPayload,
  type SubmissionDraft,
  type TrackDraft,
} from "./draft";
import { Field, Section, SelectField, TextArea } from "./fields";
import { TrackFields } from "./TrackFields";
import { TurnstileField } from "./TurnstileField";

const MAX_TRACKS = 10;
const MAX_TIMELINE = 10;

const TINGKAT_OPTIONS: [string, string][] = [
  ["KAMPUS", "Kampus"],
  ["REGIONAL", "Regional"],
  ["NASIONAL", "Nasional"],
  ["INTERNASIONAL", "Internasional"],
];

const STEP1_REQUIRED = ["firstName", "lastName", "company", "workEmail", "phone"] as const;
const STEP2_REQUIRED = ["title", "organizer", "tingkat", "description", "registrationOpenAt", "announcementAt"] as const;
const TRACK_REQUIRED = ["name", "mode", "minMembers", "maxMembers", "deadline", "registerUrl", "requirements"] as const;

/** Kolom wajib yang kosong, dicek di browser supaya pengaju tidak menunggu respons server. */
function missingFields(draft: SubmissionDraft, step: 1 | 2): Record<string, string> {
  const errors: Record<string, string> = {};
  const keys = step === 1 ? STEP1_REQUIRED : STEP2_REQUIRED;
  for (const key of keys) {
    if (!draft[key].trim()) errors[key] = "Wajib diisi";
  }
  if (step === 2) {
    draft.tracks.forEach((track, index) => {
      for (const name of TRACK_REQUIRED) {
        if (!track[name].trim()) errors[`tracks.${index}.${name}`] = "Wajib diisi";
      }
      if (track.mode !== "ONLINE" && track.mode !== "" && !track.region) {
        errors[`tracks.${index}.region`] = "Wajib diisi untuk lomba offline atau hybrid";
      }
    });
  }
  return errors;
}

/**
 * Form pengajuan lomba dua langkah. Dipakai untuk pengajuan baru dan untuk ajukan ulang
 * (`resubmitToken` diisi, data awal dari pengajuan lama).
 */
export function SubmitForm({
  initial,
  resubmitToken,
  hasPoster = false,
}: {
  initial?: SubmissionDraft;
  resubmitToken?: string;
  hasPoster?: boolean;
}) {
  const [draft, setDraft] = useState<SubmissionDraft>(() => initial ?? emptyDraft());
  const [step, setStep] = useState<1 | 2>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [poster, setPoster] = useState<File | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const set = (patch: Partial<SubmissionDraft>) => setDraft((prev) => ({ ...prev, ...patch }));

  const setTrack = (index: number, patch: Partial<TrackDraft>) =>
    setDraft((prev) => ({
      ...prev,
      tracks: prev.tracks.map((track, i) => (i === index ? { ...track, ...patch } : track)),
    }));

  const clearError = (key: string) =>
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });

  /** Isian teks satu kolom, lengkap dengan pesan error dan penghapusannya saat diubah. */
  const text = (key: "firstName" | "lastName" | "company" | "organization" | "workEmail" | "phone" | "title" | "organizer" | "instagramUrl" | "registrationOpenAt" | "announcementAt" | "description") => ({
    id: key,
    value: draft[key],
    error: errors[key],
    onChange: (value: string) => {
      set({ [key]: value } as Partial<SubmissionDraft>);
      clearError(key);
    },
  });

  function showErrors(next: Record<string, string>, text: string) {
    setErrors(next);
    setMessage(text);
    const first = Object.keys(next)[0];
    if (first) {
      // Kunci server `tracks.0.name` dipetakan ke id input `track-0-name` (lihat TrackFields).
      const match = /^tracks\.(\d+)\.(\w+)$/.exec(first);
      const id = match ? `track-${match[1]}-${match[2]}` : first;
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "center" }));
    }
  }

  function goNext() {
    const missing = missingFields(draft, 1);
    if (Object.keys(missing).length > 0) {
      showErrors(missing, "Lengkapi isian yang ditandai.");
      return;
    }
    setErrors({});
    setMessage(null);
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function onPoster(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    clearError("poster");
    if (!file) {
      setPoster(null);
      return;
    }
    if (!(POSTER_TYPES as readonly string[]).includes(file.type)) {
      setPoster(null);
      setErrors((prev) => ({ ...prev, poster: "Format harus JPG atau PNG." }));
      return;
    }
    if (file.size > POSTER_MAX_BYTES) {
      setPoster(null);
      setErrors((prev) => ({ ...prev, poster: "File lebih dari 2 MB. Kompres dulu." }));
      return;
    }
    setPoster(file);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (step === 1) {
      goNext();
      return;
    }

    const missing = missingFields(draft, 2);
    if (!captchaToken) missing.captchaToken = "Selesaikan captcha lalu coba lagi.";
    if (Object.keys(missing).length > 0) {
      showErrors({ ...errors, ...missing }, "Periksa lagi isian yang ditandai.");
      return;
    }

    setBusy(true);
    setErrors({});
    setMessage(null);
    const form = new FormData();
    form.append("data", JSON.stringify(toPayload(draft)));
    form.append("captchaToken", captchaToken ?? "");
    if (poster) form.append("poster", poster);

    try {
      if (resubmitToken) await resubmitSubmission(resubmitToken, form);
      else await createSubmission(form);
      setSentTo(draft.workEmail.trim());
    } catch (err) {
      // Captcha hanya berlaku sekali; setiap kiriman gagal memuat ulang captcha.
      setCaptchaToken(null);
      setCaptchaKey((n) => n + 1);
      setBusy(false);
      if (err instanceof SubmissionApiError && Object.keys(err.fields).length > 0) {
        const identity = Object.keys(err.fields).some((key) => (IDENTITY_KEYS as readonly string[]).includes(key));
        if (identity) setStep(1);
        showErrors(err.fields, "Periksa lagi isian yang ditandai.");
      } else {
        setMessage(err instanceof Error ? err.message : "Gagal mengirim pengajuan. Coba lagi.");
      }
    }
  }

  if (sentTo) {
    return <SentCard email={sentTo} resubmitted={Boolean(resubmitToken)} />;
  }

  const addTrack = () => {
    if (draft.tracks.length >= MAX_TRACKS) return;
    set({ tracks: [...draft.tracks, emptyTrack()] });
  };

  const removeTrack = (index: number) => set({ tracks: draft.tracks.filter((_, i) => i !== index) });

  const addTimeline = () => {
    if (draft.timeline.length >= MAX_TIMELINE) return;
    set({ timeline: [...draft.timeline, { label: "", date: "" }] });
  };

  const setTimeline = (index: number, patch: Partial<{ label: string; date: string }>) =>
    set({ timeline: draft.timeline.map((row, i) => (i === index ? { ...row, ...patch } : row)) });

  const removeTimeline = (index: number) => set({ timeline: draft.timeline.filter((_, i) => i !== index) });

  return (
    <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold text-[#9b1b3d]">
          Langkah {step} dari 2 · {step === 1 ? "Identitas" : "Data lomba"}
        </p>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#eadfe2]" aria-hidden="true">
          <div className="h-full rounded-full bg-[#9b1b3d] transition-all" style={{ width: step === 1 ? "50%" : "100%" }} />
        </div>
      </div>

      {hasPoster && step === 2 && (
        <p className="rounded-xl border border-[#eadfe2] bg-white px-4 py-3 text-sm text-[#5c4b50]">
          Poster dari pengajuan sebelumnya tetap dipakai. Unggah poster baru hanya jika ingin menggantinya.
        </p>
      )}

      {step === 1 && (
        <Section title="Identitas penyelenggara" description="Dipakai untuk konfirmasi email dan notifikasi. Tidak ditampilkan ke publik.">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Nama depan" required maxLength={50} {...text("firstName")} />
            <Field label="Nama belakang" required maxLength={50} {...text("lastName")} />
          </div>
          <Field label="Perusahaan atau universitas" required maxLength={120} {...text("company")} />
          <Field label="Organisasi (opsional)" maxLength={120} hint="Contoh: BEM, UKM, atau divisi di perusahaan." {...text("organization")} />
          <Field
            label="Email kerja"
            type="email"
            inputMode="email"
            required
            hint="Pakai email kerja. Email pribadi (gmail, yahoo, hotmail, outlook, icloud) tidak diterima."
            {...text("workEmail")}
          />
          <Field
            label="Nomor WhatsApp"
            type="tel"
            inputMode="tel"
            required
            placeholder="081234567890"
            hint="Format Indonesia, contoh 081234567890 atau +6281234567890."
            {...text("phone")}
          />
        </Section>
      )}

      {step === 2 && (
        <>
          <Section title="Data lomba" description="Data ini tampil di Beranda dan detail lomba setelah admin menyetujui.">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Judul lomba" required maxLength={150} placeholder="Nama resmi lomba" {...text("title")} />
              <Field label="Penyelenggara" required maxLength={120} placeholder="Nama penyelenggara" {...text("organizer")} />
              <SelectField
                id="tingkat"
                label="Tingkat"
                required
                placeholder="Pilih tingkat lomba"
                options={TINGKAT_OPTIONS}
                value={draft.tingkat}
                error={errors.tingkat}
                onChange={(value) => {
                  set({ tingkat: value as SubmissionDraft["tingkat"] });
                  clearError("tingkat");
                }}
              />
              <Field label="Link Instagram (opsional)" type="url" placeholder="https://instagram.com/..." {...text("instagramUrl")} />
            </div>
            <TextArea
              id="description"
              label="Deskripsi lomba"
              required
              rows={5}
              placeholder="Tujuan, kegiatan, dan hadiah utama"
              value={draft.description}
              error={errors.description}
              onChange={(value) => {
                set({ description: value });
                clearError("description");
              }}
            />
            <div className="grid gap-4 md:grid-cols-2">
              <Field
                label="Pendaftaran dibuka"
                type="date"
                required
                hint="Dibuka pukul 00.00 WIB."
                {...text("registrationOpenAt")}
              />
              <Field
                label="Pengumuman"
                type="date"
                required
                hint="Diumumkan pukul 12.00 WIB. Harus setelah batas pendaftaran semua cabang."
                {...text("announcementAt")}
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="poster" className="text-sm leading-5 font-semibold text-[#1c1316]">
                Poster (opsional)
              </label>
              <input
                id="poster"
                type="file"
                accept="image/jpeg,image/png"
                onChange={onPoster}
                aria-invalid={Boolean(errors.poster)}
                aria-describedby="poster-note"
                className="text-sm text-[#5c4b50] file:mr-4 file:rounded-full file:border-0 file:bg-[#fdf0f3] file:px-4 file:py-2 file:font-semibold file:text-[#9b1b3d]"
              />
              <p id="poster-note" className={cn("text-xs leading-4", errors.poster ? "font-medium text-[#b42318]" : "text-[#5c4b50]")}>
                {errors.poster ?? (poster ? `${poster.name} dipilih.` : "JPG atau PNG, maksimal 2 MB.")}
              </p>
            </div>
          </Section>

          <Section title="Jadwal lomba" description="Opsional. Contoh: babak penyisihan, final, atau pembekalan.">
            {draft.timeline.length === 0 && <p className="text-sm text-[#5c4b50]">Belum ada jadwal.</p>}
            {draft.timeline.map((row, index) => (
              <div key={index} className="grid gap-4 md:grid-cols-[1fr_200px_auto] md:items-end">
                <Field
                  id={`timeline-${index}-label`}
                  label="Nama tahap"
                  placeholder="Contoh: Final"
                  value={row.label}
                  error={errors[`timeline.${index}.label`]}
                  onChange={(label) => setTimeline(index, { label })}
                />
                <Field
                  id={`timeline-${index}-date`}
                  label="Tanggal"
                  type="date"
                  value={row.date}
                  error={errors[`timeline.${index}.date`]}
                  onChange={(date) => setTimeline(index, { date })}
                />
                <button type="button" onClick={() => removeTimeline(index)} className={cn(GHOST_BUTTON, "h-12 px-3 text-sm text-[#b42318]")}>
                  Hapus
                </button>
              </div>
            ))}
            {draft.timeline.length < MAX_TIMELINE && (
              <button type="button" onClick={addTimeline} className={cn(OUTLINE_BUTTON, "h-10 self-start px-4 text-sm")}>
                Tambah jadwal
              </button>
            )}
          </Section>

          <Section
            title="Cabang lomba"
            description="Minimal satu cabang, maksimal 10. Lomba individu cukup satu cabang dengan 1 anggota."
          >
            {draft.tracks.map((track, index) => (
              <TrackFields
                key={index}
                index={index}
                track={track}
                errors={errors}
                onChange={(patch) => setTrack(index, patch)}
                onRemove={draft.tracks.length > 1 ? () => removeTrack(index) : undefined}
              />
            ))}
            {draft.tracks.length < MAX_TRACKS && (
              <button type="button" onClick={addTrack} className={cn(OUTLINE_BUTTON, "h-10 self-start px-4 text-sm")}>
                Tambah cabang
              </button>
            )}
            {errors.tracks && <p className="text-sm font-medium text-[#b42318]">{errors.tracks}</p>}
          </Section>

          <Section title="Verifikasi" description="Pastikan kamu manusia sebelum mengirim.">
            <div key={captchaKey}>
              <TurnstileField resetKey={captchaKey} onToken={setCaptchaToken} />
            </div>
            {errors.captchaToken && <p className="text-sm font-medium text-[#b42318]">{errors.captchaToken}</p>}
          </Section>
        </>
      )}

      <div id="form-message" className="flex flex-wrap items-center justify-end gap-3">
        {message && (
          <p role="alert" className="mr-auto text-sm font-medium text-[#b42318]">
            {message}
            {errors._ ? ` ${errors._}` : ""}
          </p>
        )}
        {step === 2 && (
          <button type="button" onClick={() => setStep(1)} disabled={busy} className={GHOST_BUTTON}>
            Kembali
          </button>
        )}
        <Link href="/" className={GHOST_BUTTON}>
          Batal
        </Link>
        <button type="submit" disabled={busy} className={PRIMARY_BUTTON}>
          {step === 1 ? "Lanjut" : busy ? "Mengirim..." : resubmitToken ? "Kirim ulang pengajuan" : "Kirim pengajuan"}
        </button>
      </div>
    </form>
  );
}

function SentCard({ email, resubmitted }: { email: string; resubmitted: boolean }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-[#eadfe2] bg-white p-6 md:p-8">
      <h2 className="font-display text-3xl leading-10 font-bold text-[#1c1316]">
        {resubmitted ? "Pengajuan ulang terkirim" : "Pengajuan terkirim"}
      </h2>
      <p className="text-base leading-6 text-[#5c4b50]">
        Kami sudah mengirim tautan konfirmasi ke <span className="font-semibold text-[#1c1316]">{email}</span>. Klik tautan
        itu dalam 24 jam. Setelah email dikonfirmasi, pengajuanmu masuk antrean admin.
      </p>
      <p className="text-sm leading-5 text-[#5c4b50]">Belum menerima email? Periksa folder spam, atau kirim ulang lewat CS.</p>
      <Link href="/" className={cn(OUTLINE_BUTTON, "self-start")}>
        Kembali ke Beranda
      </Link>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { FIELD_NAME_LENGTH, FIELD_OPTIONS, MAX_FIELDS } from "@/app/apply-mentor/validation";
import { showToast } from "@/components/profile/Toast";
import { Badge, MentorHeading } from "@/components/mentor-dashboard/parts";
import { reloadMentor } from "@/hooks/useMentorDashboard";
import { useMentorQuery } from "@/hooks/useMentorQuery";
import type { MentorChecklist } from "@/lib/mentor-dashboard";
import { TIER_LABEL } from "@/lib/mentors";
import {
  FieldError,
  getMentorProfile,
  rupiah,
  saveMentorProfile,
  type MentorProfile,
  type ProfilePatch,
} from "@/lib/mentor-portal";
import { cn } from "@/lib/utils";
import { BUTTON, CARD, ErrorText, H4, PortalPage, QueryBoundary } from "./parts";

const BIO_MAX = 200;
const BIO_MIN = 10;

const SM_SECONDARY =
  "inline-flex min-h-10 items-center justify-center rounded-full border-[1.5px] border-[#9b1b3d] bg-white px-4 text-sm font-semibold text-[#9b1b3d] outline-none transition duration-200 hover:-translate-y-0.5 hover:bg-[#fdf0f3] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 motion-reduce:transform-none";

export function ProfileEditView() {
  return (
    <PortalPage>
      {(mentor) => {
        const incomplete = (Object.keys(mentor.checklist) as (keyof MentorChecklist)[]).some((key) => !mentor.checklist[key]);
        return (
          <>
            <MentorHeading
              title="Edit profil mentor"
              description="Profil ini tampil publik di direktori mentor. Tier hanya bisa diubah admin."
            />
            {incomplete && (
              <div>
                <Link href="/mentor/lengkapi-profil" className={SM_SECONDARY}>
                  Buka checklist profil
                </Link>
              </div>
            )}
            <Loader />
          </>
        );
      }}
    </PortalPage>
  );
}

function Loader() {
  const query = useMentorQuery(getMentorProfile);
  // Kunci mengikuti isi profil dari server, jadi isian ikut diganti setelah simpan.
  return (
    <QueryBoundary query={query}>
      {(profile) => <ProfileForm key={JSON.stringify(profile)} profile={profile} onSaved={query.reload} />}
    </QueryBoundary>
  );
}

interface Draft {
  name: string;
  bio: string;
  expertise: string[];
  meetUrl: string;
  bankName: string;
  bankAccountNo: string;
  bankAccountHolder: string;
}

const toDraft = (p: MentorProfile): Draft => ({
  name: p.name,
  bio: p.bio,
  expertise: p.expertise,
  meetUrl: p.meetUrl,
  bankName: p.bank.name ?? "",
  bankAccountNo: p.bank.accountNo ?? "",
  bankAccountHolder: p.bank.holder ?? "",
});

type Errors = Partial<Record<keyof Draft, string>>;

/** Aturan sama dengan server; server tetap memvalidasi ulang. */
function validate(d: Draft): Errors {
  const errors: Errors = {};
  if (d.name.trim().length < 2) errors.name = "Isi nama tampilan, minimal 2 karakter.";
  if (d.bio.trim().length < BIO_MIN) errors.bio = `Tulis bio minimal ${BIO_MIN} karakter.`;
  else if (d.bio.trim().length > BIO_MAX) errors.bio = `Bio maksimal ${BIO_MAX} karakter.`;
  if (d.expertise.length === 0) errors.expertise = "Pilih minimal satu bidang.";
  try {
    const url = new URL(d.meetUrl.trim());
    if (url.protocol !== "https:" || url.pathname.length <= 1) throw new Error();
  } catch {
    errors.meetUrl = "Isi tautan https, mis. https://meet.google.com/abc-defg-hij";
  }
  const bank = [d.bankName, d.bankAccountNo, d.bankAccountHolder].map((v) => v.trim());
  if (bank.some(Boolean)) {
    if (!bank[0]) errors.bankName = "Isi nama bank atau e-wallet.";
    if (!/^\d{5,30}$/.test(bank[1]!)) errors.bankAccountNo = "Nomor rekening hanya angka, 5 sampai 30 digit.";
    if (!bank[2]) errors.bankAccountHolder = "Isi nama pemilik rekening.";
  }
  return errors;
}

const LABEL = "text-sm leading-5 font-semibold text-[#1c1316]";
const INPUT =
  "w-full rounded-xl border border-[#eadfe2] bg-white px-4 text-base leading-6 text-[#1c1316] outline-none placeholder:text-[#7d6a70] focus-visible:border-[#cf2a56] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/15 aria-invalid:border-[#b42318]";

function Field({
  id,
  label,
  required,
  helper,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  helper?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={LABEL}>
        {label}
        {required && <span className="text-[#cf2a56]"> *</span>}
      </label>
      {children}
      <p id={`${id}-info`} className={cn("text-xs leading-4 font-medium", error ? "text-[#b42318]" : "text-[#7d6a70]")}>
        {error ?? helper}
      </p>
    </div>
  );
}

function ProfileForm({ profile, onSaved }: { profile: MentorProfile; onSaved: () => void }) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(profile));
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [custom, setCustom] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  // Pilihan bidang: daftar bawaan ditambah bidang milik mentor yang belum ada di daftar.
  const options = [...FIELD_OPTIONS, ...draft.expertise.filter((f) => !FIELD_OPTIONS.includes(f))];

  function toggleField(name: string) {
    const has = draft.expertise.includes(name);
    if (!has && draft.expertise.length >= MAX_FIELDS) {
      setErrors((e) => ({ ...e, expertise: `Pilih maksimal ${MAX_FIELDS} bidang.` }));
      return;
    }
    set("expertise", has ? draft.expertise.filter((f) => f !== name) : [...draft.expertise, name]);
  }

  function addCustom() {
    const name = custom.trim();
    if (name.length < FIELD_NAME_LENGTH.min || name.length > FIELD_NAME_LENGTH.max) {
      setCustomError(`Nama bidang ${FIELD_NAME_LENGTH.min}–${FIELD_NAME_LENGTH.max} karakter.`);
      return;
    }
    if (!draft.expertise.some((f) => f.toLowerCase() === name.toLowerCase())) toggleField(name);
    setCustom("");
    setCustomError(null);
    setAdding(false);
  }

  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(profile));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const found = validate(draft);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    const bankFilled = Boolean(draft.bankName.trim() || draft.bankAccountNo.trim() || draft.bankAccountHolder.trim());
    const patch: ProfilePatch = {
      name: draft.name.trim(),
      bio: draft.bio.trim(),
      expertise: draft.expertise,
      meetUrl: draft.meetUrl.trim(),
      ...(bankFilled && {
        bankName: draft.bankName.trim(),
        bankAccountNo: draft.bankAccountNo.trim(),
        bankAccountHolder: draft.bankAccountHolder.trim(),
      }),
    };
    setSaving(true);
    try {
      await saveMentorProfile(patch);
      await reloadMentor();
      onSaved();
      showToast("Profil mentor tersimpan.");
    } catch (error) {
      if (error instanceof FieldError && Object.keys(error.fields).length > 0) {
        setErrors(error.fields as Errors);
      }
      setFormError(error instanceof Error ? error.message : "Profil belum tersimpan. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <section aria-label="Profil publik" className={cn(CARD, "flex min-w-0 flex-1 flex-col gap-4 p-6")}>
          <Field id="nama" label="Nama tampilan" required helper="Tampil di direktori dan profil publik." error={errors.name}>
            <input
              id="nama"
              value={draft.name}
              onChange={(e) => set("name", e.target.value)}
              maxLength={100}
              aria-invalid={Boolean(errors.name)}
              aria-describedby="nama-info"
              className={cn(INPUT, "h-12")}
            />
          </Field>

          <Field id="bio" label="Bio singkat" required helper={`Maks. ${BIO_MAX} karakter. ${draft.bio.trim().length}/${BIO_MAX}`} error={errors.bio}>
            <textarea
              id="bio"
              value={draft.bio}
              onChange={(e) => set("bio", e.target.value)}
              rows={4}
              aria-invalid={Boolean(errors.bio)}
              aria-describedby="bio-info"
              className={cn(INPUT, "min-h-[120px] resize-y py-3")}
            />
          </Field>

          <div role="group" aria-labelledby="judul-bidang" className="flex flex-col gap-3">
            <p id="judul-bidang" className={LABEL}>
              Bidang keahlian <span className="text-[#cf2a56]">*</span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {options.map((name) => {
                const selected = draft.expertise.includes(name);
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleField(name)}
                    className={cn(
                      "h-10 rounded-full border px-3 text-sm font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40",
                      selected
                        ? "border-[#9b1b3d] bg-[#fdf0f3] text-[#7a1530]"
                        : "border-[#eadfe2] bg-white text-[#5c4b50] hover:border-[#9b1b3d]/50",
                    )}
                  >
                    {name}
                  </button>
                );
              })}
              {adding ? (
                <span className="flex items-center gap-2">
                  <input
                    autoFocus
                    value={custom}
                    onChange={(e) => setCustom(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustom();
                      }
                      if (e.key === "Escape") setAdding(false);
                    }}
                    maxLength={FIELD_NAME_LENGTH.max}
                    placeholder="Nama bidang"
                    aria-label="Nama bidang baru"
                    className={cn(INPUT, "h-10 w-44 rounded-full px-3 text-sm")}
                  />
                  <button type="button" onClick={addCustom} className="h-10 rounded-full px-3 text-sm font-semibold text-[#9b1b3d] hover:bg-[#fdf0f3]">
                    Tambah
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setAdding(true)}
                  className="h-10 rounded-full border border-[#eadfe2] bg-white px-3 text-sm font-semibold text-[#5c4b50] outline-none hover:border-[#9b1b3d]/50 focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40"
                >
                  + Tambah bidang
                </button>
              )}
            </div>
            <ErrorText>{errors.expertise ?? customError}</ErrorText>
          </div>

          {/* TODO: Connect to backend API when available (unggah CV atau portofolio mentor). */}
          <button
            type="button"
            onClick={() => showToast("Unggah CV atau portofolio belum tersedia di server.")}
            className="flex items-center gap-3 rounded-xl border border-dashed border-[#f5b8c6] bg-[#fdf0f3]/70 p-4 text-left outline-none transition hover:bg-[#fdf0f3] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" src="/img/mentor/upload.svg" width={40} height={40} className="size-10 shrink-0 rounded-lg bg-white p-2" />
            <span className="flex min-w-0 flex-col">
              <span className="text-base leading-6 font-semibold text-[#1c1316]">Unggah CV atau portofolio</span>
              <span className="text-xs leading-4 font-medium text-[#7d6a70]">PDF, maks. 5 MB. Tarik file ke sini atau klik.</span>
            </span>
          </button>
        </section>

        <aside aria-labelledby="judul-tier" className={cn(CARD, "flex w-full flex-col gap-3 p-5 lg:w-[340px] lg:shrink-0")}>
          <h2 id="judul-tier" className={H4}>
            Tier kamu
          </h2>
          <div>
            <Badge>{`${TIER_LABEL[profile.tier]} · ${rupiah(profile.price)} / paket`}</Badge>
          </div>
          {profile.reason?.trim() && (
            <p className="text-sm leading-5 text-[#5c4b50]">Alasan tier (publik): “{profile.reason.trim()}”</p>
          )}
          <p className="text-xs leading-4 font-medium text-[#7d6a70]">
            Ingin naik tier? Tambahkan bukti prestasi baru; admin akan meninjau.
          </p>
        </aside>
      </div>

      <section aria-labelledby="judul-rekening" className={cn(CARD, "flex flex-col gap-3 p-4")}>
        <h2 id="judul-rekening" className={H4}>
          Profil dan rekening honor
        </h2>
        <p className="text-sm leading-5 text-[#5c4b50]">Tier dan harga mengikuti verifikasi admin.</p>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
          <div className={cn(CARD, "flex min-w-0 flex-1 flex-col gap-2 p-4")}>
            <Field id="meet" label="Link video call" required helper="Dipakai bila kamu tidak mengisi link saat menerima sesi." error={errors.meetUrl}>
              <input
                id="meet"
                type="url"
                value={draft.meetUrl}
                onChange={(e) => set("meetUrl", e.target.value)}
                placeholder="https://meet.google.com/…"
                aria-invalid={Boolean(errors.meetUrl)}
                aria-describedby="meet-info"
                className={cn(INPUT, "h-12")}
              />
            </Field>
          </div>
          <div className={cn(CARD, "flex min-w-0 flex-1 flex-col gap-2 p-4")}>
            <p className="text-base leading-6 font-semibold text-[#1c1316]">Bank atau e-wallet · nomor · nama pemilik</p>
            <Field id="bank" label="Bank atau e-wallet" error={errors.bankName}>
              <input
                id="bank"
                value={draft.bankName}
                onChange={(e) => set("bankName", e.target.value)}
                maxLength={60}
                aria-invalid={Boolean(errors.bankName)}
                aria-describedby="bank-info"
                className={cn(INPUT, "h-11")}
              />
            </Field>
            <Field id="rekening" label="Nomor rekening" error={errors.bankAccountNo}>
              <input
                id="rekening"
                inputMode="numeric"
                autoComplete="off"
                value={draft.bankAccountNo}
                onChange={(e) => set("bankAccountNo", e.target.value.replace(/\s/g, ""))}
                maxLength={30}
                aria-invalid={Boolean(errors.bankAccountNo)}
                aria-describedby="rekening-info"
                className={cn(INPUT, "h-11")}
              />
            </Field>
            <Field id="pemilik" label="Nama pemilik" helper="Hanya untuk mentor pemilik dan admin." error={errors.bankAccountHolder}>
              <input
                id="pemilik"
                value={draft.bankAccountHolder}
                onChange={(e) => set("bankAccountHolder", e.target.value)}
                maxLength={100}
                aria-invalid={Boolean(errors.bankAccountHolder)}
                aria-describedby="pemilik-info"
                className={cn(INPUT, "h-11")}
              />
            </Field>
          </div>
        </div>
      </section>

      <ErrorText>{formError}</ErrorText>
      <div className="flex items-center justify-end gap-2.5">
        <button
          type="button"
          disabled={!dirty || saving}
          onClick={() => {
            setDraft(toDraft(profile));
            setErrors({});
            setFormError(null);
          }}
          className={cn(BUTTON.ghost, "disabled:pointer-events-none disabled:opacity-50")}
        >
          Batal
        </button>
        <button type="submit" disabled={!dirty || saving} className={cn(BUTTON.primary, "disabled:pointer-events-none disabled:opacity-50")}>
          {saving ? "Menyimpan…" : "Simpan profil"}
        </button>
      </div>
    </form>
  );
}

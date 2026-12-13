"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useId } from "react";
import { FIELD_OPTIONS, MAX_FIELDS } from "@/app/apply-mentor/validation";
import { CONTROL, ErrorText, FormSection, TextField } from "@/components/profile/form/fields";
import { TagPicker } from "@/components/profile/form/TagPicker";
import { BIO_MAX, type MentorForm } from "@/components/profile/form/useMentorForm";
import { showToast } from "@/components/profile/Toast";
import { Button, buttonVariants } from "@/components/ui/button";
import { useMentorDashboard } from "@/hooks/useMentorDashboard";
import { TIER_LABEL } from "@/lib/mentors";
import { rupiah } from "@/lib/mentor-portal";
import { cn } from "@/lib/utils";

const BANK_ANCHOR = "judul-rekening";

export function MentorSections({ form }: { form: MentorForm }) {
  const { enabled, query, profile, draft, errors, set } = form;
  const { data: mentor } = useMentorDashboard();
  const bioId = useId();

  if (!enabled) return null;

  if (!draft || !profile) {
    return (
      <FormSection title="Profil mentor">
        {query.state.status === "error" ? (
          <div role="alert" className="flex flex-col items-start gap-3">
            <p className="text-sm font-normal text-destructive">{query.state.message}</p>
            <Button type="button" variant="pill" size="lg" className="px-4 font-semibold" onClick={query.retry}>
              Coba lagi
            </Button>
          </div>
        ) : (
          <p role="status" className="text-sm font-normal text-muted-foreground">
            Memuat profil mentor…
          </p>
        )}
      </FormSection>
    );
  }

  const incomplete = mentor ? Object.values(mentor.checklist).some((done) => !done) : false;
  const reason = profile.reason?.trim();

  return (
    <>
      <FormSection
        title="Tier kamu"
        className="border-[#9B2226]/20 bg-linear-to-r from-[#FFF5F6] via-[#FFF9FA] to-white"
      >
        <span className="self-start rounded-full border border-[#9B2226]/20 bg-white px-3 py-1 text-sm font-semibold text-brand-700">
          {TIER_LABEL[profile.tier]} · {rupiah(profile.price)} / paket
        </span>
        {reason && (
          <p className="text-sm font-normal wrap-anywhere text-muted-foreground">Alasan tier (publik): “{reason}”</p>
        )}
        <p className="text-xs font-normal text-muted-foreground">
          Ingin naik tier? Tambahkan bukti prestasi baru; admin akan meninjau.
        </p>
      </FormSection>

      <FormSection
        title="Profil mentor"
        description="Tampil publik di direktori mentor. Tier hanya bisa diubah admin."
        invalid={Boolean(errors.name || errors.bio || errors.expertise)}
      >
        {incomplete && (
          <Link
            href="/mentor/lengkapi-profil"
            className={cn(
              buttonVariants({ variant: "pill-outline", size: "lg" }),
              "self-start px-4 font-semibold",
            )}
          >
            Buka checklist profil
          </Link>
        )}

        <TextField
          label="Nama tampilan"
          required
          maxLength={100}
          value={draft.name}
          error={errors.name}
          helper="Tampil di direktori dan profil publik."
          onChange={(event) => set("name", event.target.value)}
        />

        <div className="flex flex-col gap-2">
          <label htmlFor={bioId} className="text-sm font-semibold">
            Bio singkat
            <span aria-hidden="true" className="ml-1.5 text-brand-500">
              *
            </span>
          </label>
          <textarea
            id={bioId}
            rows={4}
            maxLength={BIO_MAX}
            value={draft.bio}
            aria-required
            aria-invalid={Boolean(errors.bio)}
            aria-describedby={`${bioId}-note`}
            onChange={(event) => set("bio", event.target.value)}
            className={cn(CONTROL, "h-auto min-h-30 resize-y py-3")}
          />
          {errors.bio && <ErrorText>{errors.bio}</ErrorText>}
          <p id={`${bioId}-note`} className="text-xs font-normal text-muted-foreground">
            Maks. {BIO_MAX} karakter. {draft.bio.length}/{BIO_MAX}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold">
            Bidang keahlian
            <span aria-hidden="true" className="ml-1.5 text-brand-500">
              *
            </span>
          </h3>
          <TagPicker
            noun="bidang"
            suggestions={FIELD_OPTIONS}
            selected={draft.expertise}
            max={MAX_FIELDS}
            onChange={(next) => set("expertise", next)}
          />
          {errors.expertise && <ErrorText>{errors.expertise}</ErrorText>}
        </div>

        {/* TODO: Connect to backend API when available (unggah CV atau portofolio mentor). */}
        <button
          type="button"
          onClick={() => showToast("Unggah CV atau portofolio belum tersedia di server.")}
          className="flex items-center gap-3 rounded-xl border border-dashed border-brand-300 bg-brand-50/70 p-4 text-left outline-none hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <img alt="" src="/img/mentor/upload.svg" width={40} height={40} className="size-10 shrink-0 rounded-lg bg-white p-2" />
          <span className="flex min-w-0 flex-col">
            <span className="text-base font-semibold">Unggah CV atau portofolio</span>
            <span className="text-xs font-normal text-muted-foreground">PDF, maks. 5 MB. Tarik file ke sini atau klik.</span>
          </span>
        </button>
      </FormSection>
    </>
  );
}

export function MentorBankSection({ form }: { form: MentorForm }) {
  const { draft, errors, set } = form;
  const ready = draft !== null;

  // Isi dimuat belakangan, jadi lompatan ke #judul-rekening dilakukan setelah tampil.
  useEffect(() => {
    if (ready && window.location.hash === `#${BANK_ANCHOR}`) {
      document.getElementById(BANK_ANCHOR)?.scrollIntoView({ block: "start" });
    }
  }, [ready]);

  // Status memuat dan gagal sudah ditampilkan MentorSections.
  if (!draft) return null;

  return (
    <div id={BANK_ANCHOR} className="scroll-mt-24">
      <FormSection
        title="Rekening"
        description="Untuk transfer honor. Hanya terlihat oleh kamu dan admin."
        invalid={Boolean(errors.bankName || errors.bankAccountNo || errors.bankAccountHolder)}
      >
        <div className="grid items-start gap-4 md:grid-cols-3">
          <TextField
            label="Bank atau e-wallet"
            maxLength={60}
            value={draft.bankName}
            error={errors.bankName}
            onChange={(event) => set("bankName", event.target.value)}
          />
          <TextField
            label="Nomor rekening / No Telephone"
            inputMode="numeric"
            autoComplete="off"
            maxLength={30}
            value={draft.bankAccountNo}
            error={errors.bankAccountNo}
            onChange={(event) => set("bankAccountNo", event.target.value.replace(/\s/g, ""))}
          />
          <TextField
            label="Nama pemilik"
            maxLength={100}
            value={draft.bankAccountHolder}
            error={errors.bankAccountHolder}
            onChange={(event) => set("bankAccountHolder", event.target.value)}
          />
        </div>
      </FormSection>
    </div>
  );
}

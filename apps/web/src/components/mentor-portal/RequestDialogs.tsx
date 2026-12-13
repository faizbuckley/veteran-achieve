"use client";

import Link from "next/link";
import { useState } from "react";
import { showToast } from "@/components/profile/Toast";
import { MentorDialog } from "@/components/mentor-dashboard/parts";
import { reloadMentor, useNow } from "@/hooks/useMentorDashboard";
import { acceptRequest, formatSlotRange, proposeTime, type OwnMentor } from "@/lib/mentor-dashboard";
import { formatSlot } from "@/lib/mentors";
import { rejectWithReason, type PortalRequest } from "@/lib/mentor-portal";
import { STAGE_LABEL } from "@/lib/mentor-dashboard";
import { cn } from "@/lib/utils";
import { BUTTON, ErrorText, StickyNote, firstName } from "./parts";

const DISABLED = "disabled:pointer-events-none disabled:opacity-50";
const INPUT =
  "rounded-xl border border-[#eadfe2] bg-white px-4 text-base outline-none placeholder:text-[#7d6a70] focus-visible:border-[#9b1b3d] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/20 aria-invalid:border-[#b42318]";

/** Menjalankan aksi, memuat ulang data mentor dan daftar, lalu menutup dialog. */
function useAction(onDone: () => void, onClose: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await reloadMentor();
      onDone();
      showToast(success);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Belum berhasil. Coba lagi.");
      setBusy(false);
    }
  }
  return { busy, error, run };
}

interface DialogProps {
  item: PortalRequest;
  onClose: () => void;
  onDone: () => void;
}

const isMeetLink = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.pathname.length > 1;
  } catch {
    return false;
  }
};

export function AcceptDialog({ item, hasDefaultLink, onClose, onDone }: DialogProps & { hasDefaultLink: boolean }) {
  const { busy, error, run } = useAction(onDone, onClose);
  const [link, setLink] = useState("");
  const trimmed = link.trim();
  const invalid = trimmed !== "" && !isMeetLink(trimmed);
  const missing = !hasDefaultLink && trimmed === "";

  return (
    <MentorDialog
      title="Terima permintaan"
      description={`${item.teamName} · ${STAGE_LABEL[item.stage]} · ${formatSlotRange(item.slot)}`}
      onClose={onClose}
      actions={
        <>
          <button type="button" onClick={onClose} className={BUTTON.ghost}>
            Batal
          </button>
          <button
            type="button"
            disabled={busy || invalid || missing}
            onClick={() => void run(() => acceptRequest(item.id, trimmed || undefined), "Sesi terkonfirmasi. Link meeting dibagikan ke tim.")}
            className={cn(BUTTON.primary, DISABLED)}
          >
            {busy ? "Menyimpan…" : "Terima sesi"}
          </button>
        </>
      }
    >
      <StickyNote author={firstName(item.buyerName)} note={item.buyerNote} updatedAt={item.buyerNoteUpdatedAt} />
      <label className="flex flex-col gap-1.5">
        <span className="text-sm leading-5 font-semibold text-[#1c1316]">
          Link meeting{!hasDefaultLink && <span className="text-[#cf2a56]"> *</span>}
        </span>
        <input
          type="url"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://meet.google.com/…"
          aria-invalid={invalid}
          className={cn(INPUT, "min-h-12")}
        />
        <span className="text-xs leading-4 font-medium text-[#7d6a70]">
          {invalid
            ? "Tautan belum benar. Contoh: https://meet.google.com/abc-defg-hij"
            : hasDefaultLink
              ? "Kosongkan untuk memakai link meeting di profilmu. Link dibagikan setelah sesi dikonfirmasi."
              : "Link meeting dibagikan kepada pembeli setelah sesi dikonfirmasi."}
        </span>
      </label>
      <ErrorText>{error}</ErrorText>
    </MentorDialog>
  );
}

export function ProposeDialog({ item, mentor, onClose, onDone }: DialogProps & { mentor: OwnMentor }) {
  const { busy, error, run } = useAction(onDone, onClose);
  const now = useNow();
  const taken = new Set(mentor.requests.map((r) => r.proposedSlotId).filter(Boolean));
  const options = mentor.slots.filter(
    (s) => !s.booked && !taken.has(s.id) && new Date(s.startsAt).getTime() > now && s.startsAt !== item.slot.startsAt,
  );
  const [choice, setChoice] = useState<string | null>(null);

  return (
    <MentorDialog
      title="Usulkan waktu lain"
      description={`${item.teamName} meminta ${formatSlot(item.slot.startsAt)} WIB. Pilih slot terbukamu sebagai usulan; tim bisa menerima atau memilih waktu lain.`}
      onClose={onClose}
      actions={
        <>
          <button type="button" onClick={onClose} className={BUTTON.ghost}>
            Batal
          </button>
          <button
            type="button"
            disabled={busy || !choice}
            onClick={() => void run(() => proposeTime(item.id, choice!), "Usulan waktu terkirim ke tim.")}
            className={cn(BUTTON.primary, DISABLED)}
          >
            {busy ? "Mengirim…" : "Kirim usulan"}
          </button>
        </>
      }
    >
      {options.length === 0 ? (
        <p className="text-sm leading-5 text-[#5c4b50]">
          Belum ada slot kosong lain.{" "}
          <Link href="/mentor/ketersediaan" className="font-semibold text-[#9b1b3d] underline-offset-2 hover:underline">
            Buka slot baru
          </Link>{" "}
          dulu, lalu kirim usulan.
        </p>
      ) : (
        <div role="radiogroup" aria-label="Slot usulan" className="flex flex-wrap gap-2">
          {options.map((slot) => (
            <button
              key={slot.id}
              type="button"
              role="radio"
              aria-checked={choice === slot.id}
              onClick={() => setChoice(slot.id)}
              className={cn(
                "min-h-10 rounded-full border px-3.5 text-sm font-semibold outline-none transition focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/30",
                choice === slot.id
                  ? "border-[#9b1b3d] bg-[#fdf0f3] text-[#7a1530]"
                  : "border-[#eadfe2] bg-white text-[#5c4b50] hover:border-[#9b1b3d]/50",
              )}
            >
              {formatSlot(slot.startsAt)}
            </button>
          ))}
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </MentorDialog>
  );
}

const REASON_MIN = 3;
const REASON_MAX = 300;

export function RejectDialog({ item, onClose, onDone }: DialogProps) {
  const { busy, error, run } = useAction(onDone, onClose);
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();
  const [touched, setTouched] = useState(false);
  const invalid = trimmed.length < REASON_MIN;

  return (
    <MentorDialog
      title="Tolak permintaan"
      description={`${item.teamName} · ${STAGE_LABEL[item.stage]} · ${formatSlot(item.slot.startsAt)} WIB. Alasan wajib diisi dan akan dilihat pembeli. Jatah sesi tim dikembalikan dan slotnya dibuka lagi.`}
      onClose={onClose}
      actions={
        <>
          <button type="button" onClick={onClose} className={BUTTON.ghost}>
            Batal
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setTouched(true);
              if (invalid) return;
              void run(() => rejectWithReason(item.id, trimmed), "Permintaan ditolak. Tim sudah diberi tahu.");
            }}
            className={cn(BUTTON.primary, DISABLED)}
          >
            {busy ? "Memproses…" : "Tolak permintaan"}
          </button>
        </>
      }
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-sm leading-5 font-semibold text-[#1c1316]">
          Alasan menolak <span className="text-[#cf2a56]">*</span>
        </span>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          onBlur={() => setTouched(true)}
          maxLength={REASON_MAX}
          rows={5}
          placeholder="Ceritakan singkat alasanmu…"
          aria-invalid={touched && invalid}
          className={cn(INPUT, "min-h-32 resize-y py-3")}
        />
        <span className={cn("text-xs leading-4 font-medium", touched && invalid ? "text-[#b42318]" : "text-[#7d6a70]")}>
          {touched && invalid ? `Tulis alasan minimal ${REASON_MIN} karakter.` : `${trimmed.length}/${REASON_MAX} karakter`}
        </span>
      </label>
      <ErrorText>{error}</ErrorText>
    </MentorDialog>
  );
}

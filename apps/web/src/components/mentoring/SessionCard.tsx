"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CircleAlert, CircleHelp, Clock, Video } from "lucide-react";
import { BUTTON } from "@/components/membership/parts";
import { BUTTON_SM } from "@/components/mentor/parts";
import { showToast } from "@/components/profile/Toast";
import {
  requestSession,
  respondProposal,
  reviewSession,
  withdrawSession,
  type Mentoring,
  type MentoringSession,
  type SessionStage,
} from "@/lib/mentors";
import { cn } from "@/lib/utils";
import { Alert, Badge, CAPTION, CARD_BOX, ChoiceChip, H4, LABEL } from "./parts";
import { dateLabel, dayKey, dayLabel, deadlineLabel, rangeLabel, startLabel, timeLabel } from "./time";

export interface FreeSlot {
  id: string;
  startsAt: string;
  endsAt: string;
}

const STAGE_COPY: Record<SessionStage, { title: string; subtitle: string; number: 1 | 2 }> = {
  IDE: { title: "Sesi Ideate", subtitle: "60 menit · online · validasi ide & strategi", number: 1 },
  REVIEW: { title: "Sesi Review", subtitle: "60 menit · online · cek karya sebelum dikumpulkan", number: 2 },
};

const GHOST =
  "inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold text-[#9b1b3d] outline-none hover:bg-[#fdf0f3] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 disabled:pointer-events-none disabled:opacity-60";
const DISABLED = "disabled:pointer-events-none disabled:opacity-60";

/** Menjalankan satu aksi server, lalu memuat ulang halaman. Pesan gagal dari server tampil di toast. */
function useAction(onChanged: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    try {
      await action();
      showToast(success);
    } catch (error) {
      showToast((error as Error).message);
    } finally {
      await onChanged();
      setBusy(false);
    }
  }
  return { busy, run };
}

export function SessionCard({
  stage,
  session,
  mentoring,
  slots,
  mentorFirstName,
  hasIdeSession,
  onChanged,
}: {
  stage: SessionStage;
  session: MentoringSession | undefined;
  mentoring: Mentoring;
  slots: FreeSlot[];
  mentorFirstName: string;
  hasIdeSession: boolean;
  onChanged: () => Promise<void>;
}) {
  const copy = STAGE_COPY[stage];
  const { busy, run } = useAction(onChanged);
  // "Ubah waktu" / "Pilih waktu lain": permintaan lama dilepas setelah slot baru dipilih.
  const [repicking, setRepicking] = useState(false);

  const header = (badge: React.ReactNode) => (
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h3 className={H4}>{copy.title}</h3>
        <p className="text-sm leading-5 text-[#5c4b50]">{copy.subtitle}</p>
      </div>
      {badge}
    </div>
  );

  const card = (children: React.ReactNode) => (
    <article aria-label={`Sesi ${copy.number}`} className={`${CARD_BOX} flex w-full flex-col gap-3.5 p-5`}>
      {children}
    </article>
  );

  // ---------- Belum ada permintaan untuk tahap ini ----------
  if (!session) {
    if (mentoring.status === "HANGUS") {
      return card(
        <>
          {header(<Badge tone="neutral">Kedaluwarsa</Badge>)}
          <Alert icon={CircleAlert} accent="muted" title="Batas pemesanan sudah lewat">
            {mentoring.messageDeadline
              ? `Slot hanya bisa dipesan sampai ${deadlineLabel(mentoring.messageDeadline)}. `
              : ""}
            Sesi yang belum dipakai otomatis hangus.
          </Alert>
        </>,
      );
    }
    if (mentoring.status === "DIBATALKAN") {
      return card(
        <>
          {header(<Badge tone="neutral">Dibatalkan</Badge>)}
          <p className="text-sm leading-5 text-[#5c4b50]">Pesanan ini dibatalkan sebelum sesi dijadwalkan.</p>
        </>,
      );
    }
    if (mentoring.status !== "ACTIVE") {
      return card(
        <>
          {header(<Badge tone="neutral">Belum dijadwalkan</Badge>)}
          <p className="text-sm leading-5 text-[#5c4b50]">
            Slot bisa dipilih setelah pembayaran berhasil.
          </p>
        </>,
      );
    }
    if (stage === "REVIEW" && !hasIdeSession) {
      return card(
        <>
          {header(<Badge tone="neutral">Belum dijadwalkan</Badge>)}
          <p className="text-sm leading-5 text-[#5c4b50]">
            Ajukan Sesi 1 dulu. Setelah itu kamu bisa memilih jadwal Sesi 2.
          </p>
        </>,
      );
    }
    return card(
      <>
        {header(<Badge tone="neutral">Belum dijadwalkan</Badge>)}
        <SlotPicker
          slots={slots}
          busy={busy}
          onSubmit={(slotId) =>
            run(() => requestSession(mentoring.id, stage, slotId), `Permintaan Sesi ${copy.number} terkirim.`)
          }
        />
      </>,
    );
  }

  const slot = session.slot;

  // ---------- Menunggu persetujuan mentor ----------
  if (session.state === "MENUNGGU_MENTOR") {
    return card(
      <>
        {header(<Badge tone="warn">Menunggu mentor</Badge>)}
        <Alert
          icon={Clock}
          accent="warn"
          title={slot ? `Permintaan terkirim · ${startLabel(slot.startsAt)}` : "Permintaan terkirim"}
        >
          Menunggu persetujuan {mentorFirstName}
          {session.respondBy ? `, paling lambat ${deadlineLabel(session.respondBy)}` : ", paling lambat 24 jam"}.
          Kamu akan dapat notifikasi.
        </Alert>
        {repicking ? (
          <SlotPicker
            slots={slots}
            busy={busy}
            submitLabel="Kirim waktu baru"
            onCancel={() => setRepicking(false)}
            onSubmit={(slotId) =>
              run(async () => {
                await withdrawSession(session.id);
                await requestSession(mentoring.id, stage, slotId);
                setRepicking(false);
              }, "Waktu sesi diubah. Menunggu persetujuan mentor.")
            }
          />
        ) : (
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              className={`${BUTTON.secondary} ${DISABLED}`}
              disabled={busy}
              onClick={() => setRepicking(true)}
            >
              Ubah waktu
            </button>
            <button
              type="button"
              className={GHOST}
              disabled={busy}
              onClick={() => {
                if (window.confirm("Batalkan permintaan ini? Slotnya akan dilepas.")) {
                  void run(() => withdrawSession(session.id), "Permintaan dibatalkan.");
                }
              }}
            >
              Batalkan permintaan
            </button>
          </div>
        )}
      </>,
    );
  }

  // ---------- Mentor mengusulkan waktu lain ----------
  if (session.state === "USULAN_WAKTU") {
    const proposed = slots.find((s) => s.id === session.proposedSlotId);
    return card(
      <>
        {header(<Badge tone="cream">Usulan waktu lain</Badge>)}
        <Alert
          icon={CircleHelp}
          accent="brand"
          title={
            proposed
              ? `${mentorFirstName} mengusulkan ${startLabel(proposed.startsAt)}`
              : `${mentorFirstName} mengusulkan waktu lain`
          }
        >
          {slot ? `Waktu yang kamu minta (${startLabel(slot.startsAt)}) tidak bisa. ` : ""}
          Terima usulan atau pilih slot lain
          {session.respondBy ? ` sebelum ${deadlineLabel(session.respondBy)}` : ""}.
        </Alert>
        {repicking ? (
          <SlotPicker
            slots={slots.filter((s) => s.id !== session.proposedSlotId)}
            busy={busy}
            submitLabel="Kirim waktu baru"
            onCancel={() => setRepicking(false)}
            onSubmit={(slotId) =>
              run(async () => {
                await respondProposal(session.id, false);
                await requestSession(mentoring.id, stage, slotId);
                setRepicking(false);
              }, "Usulan ditolak. Permintaan waktu baru terkirim.")
            }
          />
        ) : (
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              className={`${BUTTON.primary} ${DISABLED}`}
              disabled={busy}
              onClick={() => run(() => respondProposal(session.id, true), "Usulan diterima. Jadwal terkonfirmasi.")}
            >
              Terima usulan
            </button>
            <button
              type="button"
              className={`${BUTTON.secondary} ${DISABLED}`}
              disabled={busy}
              onClick={() => setRepicking(true)}
            >
              Pilih waktu lain
            </button>
          </div>
        )}
      </>,
    );
  }

  // ---------- Jadwal tetap ----------
  if (session.state === "TERKONFIRMASI") {
    return card(
      <>
        {header(<Badge tone="brand">Terkonfirmasi</Badge>)}
        <Alert icon={Video} accent="brand" title={slot ? rangeLabel(slot) : "Jadwal terkonfirmasi"}>
          {session.meetUrl ? (
            <>
              Link meeting:{" "}
              <a
                href={session.meetUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[#9b1b3d] underline-offset-2 hover:underline"
              >
                {session.meetUrl.replace(/^https?:\/\//, "")}
              </a>
            </>
          ) : (
            "Link meeting belum diisi mentor. Cek lagi menjelang sesi."
          )}
        </Alert>
        {session.meetUrl && (
          <div className="flex flex-wrap gap-2.5">
            <a href={session.meetUrl} target="_blank" rel="noreferrer" className={BUTTON.primary}>
              Gabung meeting
            </a>
          </div>
        )}
        <p className={CAPTION}>
          Jadwal sudah tetap dan tidak bisa diubah. Kalau mentor membatalkan, jatah sesi kembali dan kamu bisa memilih slot
          lain.
        </p>
      </>,
    );
  }

  // ---------- Pembeli tidak hadir ----------
  if (session.state === "HANGUS") {
    return card(
      <>
        {header(<Badge tone="neutral">Hangus</Badge>)}
        <Alert icon={CircleAlert} accent="muted" title="Hangus · kamu tidak hadir">
          {slot ? `Sesi ${dateLabel(slot.startsAt)} ditandai mentor tidak dihadiri. ` : ""}
          Sesi ini tidak bisa diberi ulasan. Hubungi Customer Service bila kamu keberatan.
        </Alert>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/customer-service" className={BUTTON.secondary}>
            Buka Customer Service
          </Link>
        </div>
      </>,
    );
  }

  // ---------- Selesai ----------
  return card(
    <>
      {header(<Badge tone="neutral">Selesai</Badge>)}
      {slot && <p className="text-sm leading-5 text-[#5c4b50]">Sesi selesai · {dateLabel(slot.startsAt)} · 60 menit</p>}
      {session.rating !== null ? (
        <p className="text-sm leading-5 font-semibold text-[#1c1316]">Ulasanmu: ★ {session.rating} dari 5</p>
      ) : (
        <ReviewForm
          busy={busy}
          onSubmit={(rating, review) =>
            run(() => reviewSession(session.id, rating, review), "Terima kasih, ulasanmu terkirim.")
          }
        />
      )}
    </>,
  );
}

function ReviewForm({
  busy,
  onSubmit,
}: {
  busy: boolean;
  onSubmit: (rating: number, review?: string) => Promise<void>;
}) {
  const [rating, setRating] = useState<number | null>(null);
  const [review, setReview] = useState("");

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (rating) void onSubmit(rating, review.trim() || undefined);
      }}
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm leading-5 font-semibold text-[#1c1316]">Seberapa membantu sesi ini?</legend>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <ChoiceChip key={n} selected={rating === n} onClick={() => setRating(n)} label={`Nilai ${n} dari 5`}>
              ★ {n}
            </ChoiceChip>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>Ulasan (opsional)</span>
        <textarea
          value={review}
          onChange={(e) => setReview(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="Apa yang paling membantu dari sesi ini?"
          className="w-full resize-y rounded-xl border border-[#eadfe2] bg-white px-3 py-2 text-sm leading-5 text-[#1c1316] outline-none placeholder:text-[#7d6a70] focus-visible:border-[#9b1b3d] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/20"
        />
      </label>
      <div>
        <button type="submit" className={`${BUTTON.primary} ${DISABLED}`} disabled={busy || rating === null}>
          Kirim ulasan
        </button>
      </div>
      <p className={CAPTION}>Ulasan hanya bisa dikirim sekali dan membantu tim lain memilih mentor.</p>
    </form>
  );
}

/** Pilih tanggal lalu jam dari slot kosong mentor (GET /mentors/:id). */
function SlotPicker({
  slots,
  busy,
  onSubmit,
  onCancel,
  submitLabel = "Kirim permintaan",
}: {
  slots: FreeSlot[];
  busy: boolean;
  onSubmit: (slotId: string) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
}) {
  const days = useMemo(() => {
    const map = new Map<string, FreeSlot[]>();
    for (const s of slots) {
      const key = dayKey(s.startsAt);
      map.set(key, [...(map.get(key) ?? []), s]);
    }
    return [...map.entries()];
  }, [slots]);

  const [day, setDay] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<string | null>(null);
  const activeDay = days.find(([key]) => key === day) ?? days[0];
  const selected = activeDay?.[1].find((s) => s.id === slotId) ?? null;

  if (days.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm leading-5 text-[#5c4b50]">
          Mentor belum membuka slot kosong. Cek lagi nanti, kamu juga akan tahu dari profil mentor.
        </p>
        {onCancel && (
          <div>
            <button type="button" className={BUTTON_SM} onClick={onCancel}>
              Batal
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      <p className={LABEL}>Pilih tanggal</p>
      <div role="group" aria-label="Tanggal" className="flex flex-wrap gap-2">
        {days.map(([key, items]) => (
          <ChoiceChip
            key={key}
            selected={activeDay?.[0] === key}
            onClick={() => {
              setDay(key);
              setSlotId(null);
            }}
          >
            {dayLabel(items[0].startsAt)}
          </ChoiceChip>
        ))}
      </div>
      <p className={LABEL}>Slot tersedia · WIB</p>
      <div role="group" aria-label="Jam" className="flex flex-wrap gap-2">
        {activeDay?.[1].map((s) => (
          <ChoiceChip key={s.id} selected={slotId === s.id} onClick={() => setSlotId(s.id)}>
            {timeLabel(s.startsAt)}
          </ChoiceChip>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          className={cn(BUTTON.primary, DISABLED)}
          disabled={busy || !selected}
          onClick={() => selected && void onSubmit(selected.id)}
        >
          {busy ? "Mengirim…" : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className={GHOST} disabled={busy} onClick={onCancel}>
            Batal
          </button>
        )}
      </div>
      <p className={CAPTION}>
        Mentor punya 24 jam untuk menerima. Slot ditahan selama menunggu, jadi tidak bisa dipesan tim lain.
      </p>
    </div>
  );
}

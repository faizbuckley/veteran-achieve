"use client";

import Link from "next/link";
import { useState } from "react";
import { showToast, Toaster } from "@/components/profile/Toast";
import { reloadMentor, useNow } from "@/hooks/useMentorDashboard";
import {
  CHECKLIST_LABEL,
  STAGE_LABEL,
  acceptRequest,
  cancelSession,
  completeSession,
  formatDeadline,
  formatRemaining,
  formatRupiah,
  formatSlotRange,
  proposeTime,
  weekStart,
  DAY,
  type MentorChecklist,
  type MentorRequest,
  type MentorScheduleItem,
  type OwnMentor,
} from "@/lib/mentor-dashboard";
import { TIER_LABEL, formatRating, formatSlot } from "@/lib/mentors";
import { cn } from "@/lib/utils";
import {
  AcceptanceToggle,
  BUTTON,
  BUTTON_SM,
  Badge,
  BuyerNote,
  CARD,
  EmptyState,
  H4,
  MentorDialog,
  MentorGate,
  MentorHeading,
  StatCard,
} from "./parts";

// Figma: "Mentor / Desktop · Dashboard" (621:35130), "· Jeda" (621:35199),
// "· Belum ada permintaan" (621:35239), dan dialog Terima / Usulkan / Tolak.

export function MentorDashboardView() {
  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-5">
      <Toaster />
      <MentorGate>{(data) => <Dashboard data={data} />}</MentorGate>
    </div>
  );
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

function Dashboard({ data }: { data: OwnMentor }) {
  const now = useNow();
  const { cards } = data;
  const missing = (Object.keys(data.checklist) as (keyof MentorChecklist)[]).filter((key) => !data.checklist[key]);
  const firstRequest = data.requests[0];

  return (
    <>
      <MentorHeading
        title={`Halo, ${firstName(data.name)}`}
        description={
          data.paused
            ? "Penerimaan sedang dijeda. Sesi yang sudah terkonfirmasi tetap berjalan."
            : "Kelola kapasitas mingguan dan slot 60 menit. Jeda membatasi pembelian baru."
        }
        aside={
          <>
            <Badge>{`Mentor ${TIER_LABEL[data.tier]} · ${formatRupiah(data.price)} / paket`}</Badge>
            <Link href="/beranda" className={BUTTON_SM.secondary}>
              Beralih ke mode mahasiswa
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap gap-2.5">
        <Link href="/notifikasi" className={BUTTON_SM.secondary}>
          Notifikasi mentor
        </Link>
        {missing.length > 0 && (
          <Link href="/mentor/ketersediaan#checklist" className={BUTTON_SM.secondary}>
            Buka checklist profil
          </Link>
        )}
      </div>

      {missing.length > 0 && (
        <section className="flex flex-col gap-1 rounded-2xl border border-[#ebc55c] bg-[#fff6db] p-4">
          <p className="text-sm leading-5 font-semibold text-[#6b4b00]">Profilmu belum tampil di Cari Mentor</p>
          <p className="text-sm leading-5 text-[#6b4b00]">
            Lengkapi dulu: {missing.map((key) => CHECKLIST_LABEL[key].toLowerCase()).join(", ")}.
          </p>
        </section>
      )}

      <AcceptanceToggle paused={data.paused} />

      <section aria-label="Ringkasan mentor" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Kapasitas minggu ini"
          value={`${cards.sessionsThisWeek.used} / ${cards.sessionsThisWeek.capacity} sesi`}
          hint="Slot 60 menit"
        />
        <StatCard
          title="Rating"
          value={cards.rating.count > 0 ? `${formatRating(cards.rating.average)} · ${cards.rating.count} ulasan` : "Belum ada ulasan"}
          hint="Dari sesi berstatus selesai"
        />
        <StatCard
          title="Perkiraan honor Jumat"
          value={formatRupiah(cards.honorThisWeek)}
          hint={cards.honorThisWeek > 0 ? "Setelah potongan platform 20%" : "Belum ada sesi selesai minggu ini"}
        />
        <StatCard
          title="Permintaan menunggu"
          value={`${cards.pendingRequests.count} permintaan`}
          hint={
            cards.pendingRequests.oldestRespondBy && now
              ? `Sisa ${formatRemaining(new Date(cards.pendingRequests.oldestRespondBy).getTime() - now)} · batas 24 jam`
              : "Belum ada permintaan sesi"
          }
        />
      </section>

      {firstRequest && <BuyerNote note={firstRequest.buyerNote} updatedAt={firstRequest.buyerNoteUpdatedAt} />}

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <section id="permintaan" aria-labelledby="judul-permintaan" className="flex min-w-0 flex-1 scroll-mt-6 flex-col gap-3">
          <h2 id="judul-permintaan" className={H4}>
            Permintaan menunggu
          </h2>
          {data.requests.length === 0 ? (
            <EmptyState
              title="Belum ada permintaan baru"
              body={
                data.paused
                  ? "Jeda hanya menutup pembelian baru. Pembeli aktif tetap dapat memesan sesi berikutnya."
                  : "Permintaan muncul di sini saat tim memilih slotmu. Buka lebih banyak slot agar mudah ditemukan."
              }
              action={
                <Link href="/mentor/ketersediaan" className={BUTTON.secondary}>
                  Atur ketersediaan
                </Link>
              }
            />
          ) : (
            data.requests.map((item) => <RequestCard key={item.id} item={item} data={data} />)
          )}
        </section>

        <UpcomingSessions schedule={data.schedule} />
      </div>

      <WeekSchedule schedule={data.schedule} />
    </>
  );
}

type Action = "terima" | "usul" | "tolak" | null;

/** Figma: "Permintaan · Tim …". */
function RequestCard({ item, data }: { item: MentorRequest; data: OwnMentor }) {
  const [dialog, setDialog] = useState<Action>(null);
  const waiting = item.state === "MENUNGGU_MENTOR";
  const proposed = item.proposedSlotId ? data.slots.find((s) => s.id === item.proposedSlotId) : null;

  return (
    <article className={cn(CARD, "flex flex-col gap-2.5 p-5")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5 text-sm leading-5">
          <p className="font-semibold text-[#1c1316]">{item.buyerName}</p>
          <p className="text-[#5c4b50]">
            {STAGE_LABEL[item.stage]} · {formatSlot(item.slot.startsAt)} WIB
          </p>
        </div>
        <Badge tone="warn">{waiting ? "Menunggu kamu" : "Menunggu tim"}</Badge>
      </div>
      {item.buyerNote?.trim() && (
        <p className="text-sm leading-5 text-[#5c4b50]">Catatan tim: “{item.buyerNote.trim()}”</p>
      )}
      {waiting ? (
        <>
          {item.respondBy && (
            <p className="text-xs leading-4 font-medium text-[#7d6a70]">
              Respons sebelum {formatDeadline(item.respondBy)}. Lewat dari itu permintaan otomatis batal dan slot dibuka lagi.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={() => setDialog("terima")} className={BUTTON.primary}>
              Terima
            </button>
            <button type="button" onClick={() => setDialog("usul")} className={BUTTON.secondary}>
              Usulkan waktu lain
            </button>
            <button type="button" onClick={() => setDialog("tolak")} className={BUTTON.ghost}>
              Tolak
            </button>
          </div>
        </>
      ) : (
        <p className="text-xs leading-4 font-medium text-[#7d6a70]">
          Kamu mengusulkan {proposed ? `${formatSlot(proposed.startsAt)} WIB` : "waktu lain"}.
          {item.respondBy && ` Tim perlu menjawab sebelum ${formatDeadline(item.respondBy)}.`}
        </p>
      )}

      {dialog === "terima" && <AcceptDialog item={item} hasDefaultLink={data.checklist.meetUrl} onClose={() => setDialog(null)} />}
      {dialog === "usul" && <ProposeDialog item={item} data={data} onClose={() => setDialog(null)} />}
      {dialog === "tolak" && <RejectDialog item={item} onClose={() => setDialog(null)} />}
    </article>
  );
}

/** Jalankan aksi, muat ulang dashboard, lalu tutup dialog. */
function useAction(onClose: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await reloadMentor();
      showToast(success);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Belum berhasil. Coba lagi.");
      setBusy(false);
    }
  }
  return { busy, error, run };
}

function ErrorText({ children }: { children: string | null }) {
  return children ? (
    <p role="alert" className="text-sm leading-5 font-medium text-[#b42318]">
      {children}
    </p>
  ) : null;
}

const isMeetLink = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.pathname.length > 1;
  } catch {
    return false;
  }
};

/** Figma: "Terima & link meeting" (621:35482). */
function AcceptDialog({ item, hasDefaultLink, onClose }: { item: MentorRequest; hasDefaultLink: boolean; onClose: () => void }) {
  const { busy, error, run } = useAction(onClose);
  const [link, setLink] = useState("");
  const trimmed = link.trim();
  const invalid = trimmed !== "" && !isMeetLink(trimmed);
  const missing = !hasDefaultLink && trimmed === "";

  return (
    <MentorDialog
      title="Terima permintaan"
      description={`${item.buyerName} · ${STAGE_LABEL[item.stage]} · ${formatSlotRange(item.slot)}`}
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
            className={cn(BUTTON.primary, "disabled:pointer-events-none disabled:opacity-50")}
          >
            {busy ? "Menyimpan…" : "Terima sesi"}
          </button>
        </>
      }
    >
      <BuyerNote note={item.buyerNote} updatedAt={item.buyerNoteUpdatedAt} />
      <label className="flex flex-col gap-1.5">
        <span className="text-sm leading-5 font-semibold">
          Link meeting{!hasDefaultLink && <span className="text-[#b42318]"> *</span>}
        </span>
        <input
          type="url"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://meet.google.com/…"
          aria-invalid={invalid}
          className="min-h-12 rounded-xl border border-[#eadfe2] bg-white px-4 text-sm outline-none focus-visible:border-[#9b1b3d] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/20 aria-invalid:border-[#b42318]"
        />
        <span className="text-xs leading-4 text-[#7d6a70]">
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

/** Figma: "Usulkan waktu lain" (621:35401). Pilihan dari slot kosongmu sendiri. */
function ProposeDialog({ item, data, onClose }: { item: MentorRequest; data: OwnMentor; onClose: () => void }) {
  const { busy, error, run } = useAction(onClose);
  const now = useNow();
  const taken = new Set(data.requests.map((r) => r.proposedSlotId).filter(Boolean));
  const options = data.slots.filter(
    (s) => !s.booked && !taken.has(s.id) && new Date(s.startsAt).getTime() > now && s.startsAt !== item.slot.startsAt,
  );
  const [choice, setChoice] = useState<string | null>(null);

  return (
    <MentorDialog
      title="Usulkan waktu lain"
      description={`${item.buyerName} meminta ${formatSlot(item.slot.startsAt)} WIB. Pilih slot terbukamu sebagai usulan; tim bisa menerima atau memilih waktu lain.`}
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
            className={cn(BUTTON.primary, "disabled:pointer-events-none disabled:opacity-50")}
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
                "min-h-10 rounded-full border px-3.5 text-sm font-medium outline-none transition focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/30",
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

/** Figma: "Tolak permintaan" (621:35632). */
function RejectDialog({ item, onClose }: { item: MentorRequest; onClose: () => void }) {
  const { busy, error, run } = useAction(onClose);
  return (
    <MentorDialog
      title="Tolak permintaan"
      description={`${item.buyerName} · ${STAGE_LABEL[item.stage]} · ${formatSlot(item.slot.startsAt)} WIB. Jatah sesi tim dikembalikan dan slotnya dibuka lagi.`}
      onClose={onClose}
      actions={
        <>
          <button type="button" onClick={onClose} className={BUTTON.ghost}>
            Batal
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void run(() => cancelSession(item.id), "Permintaan ditolak. Tim sudah diberi tahu.")}
            className={cn(BUTTON.primary, "disabled:pointer-events-none disabled:opacity-50")}
          >
            {busy ? "Memproses…" : "Tolak permintaan"}
          </button>
        </>
      }
    >
      <ErrorText>{error}</ErrorText>
    </MentorDialog>
  );
}

/** Figma: "Sesi mendatang". */
function UpcomingSessions({ schedule }: { schedule: MentorScheduleItem[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? schedule : schedule.slice(0, 3);
  return (
    <section aria-labelledby="judul-mendatang" className={cn(CARD, "flex w-full flex-col p-5 lg:w-95 lg:shrink-0")}>
      <h2 id="judul-mendatang" className={H4}>
        Sesi mendatang
      </h2>
      {schedule.length === 0 ? (
        <p className="py-3 text-sm leading-5 text-[#5c4b50]">Belum ada sesi terkonfirmasi.</p>
      ) : (
        <ul className="flex flex-col">
          {shown.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 flex-col gap-0.5 text-sm leading-5">
                <p className="font-semibold text-[#1c1316]">{formatSlot(s.slot.startsAt)} WIB</p>
                <p className="text-[#5c4b50]">
                  {s.buyerName} · {STAGE_LABEL[s.stage]}
                </p>
              </div>
              <Badge>Terkonfirmasi</Badge>
            </li>
          ))}
        </ul>
      )}
      {schedule.length > 3 && (
        <button type="button" onClick={() => setAll((v) => !v)} className={cn(BUTTON.secondary, "w-full")}>
          {all ? "Tampilkan lebih sedikit" : "Lihat semua sesi"}
        </button>
      )}
    </section>
  );
}

/** Figma: "Jadwal sesi minggu ini". Tandai selesai hanya setelah jadwal lewat (FR-32). */
function WeekSchedule({ schedule }: { schedule: MentorScheduleItem[] }) {
  const now = useNow();
  const start = weekStart(now);
  const thisWeek = schedule.filter((s) => {
    const t = new Date(s.slot.startsAt).getTime();
    return t >= start && t < start + 7 * DAY;
  });

  return (
    <section aria-labelledby="judul-minggu-ini" className={cn(CARD, "flex flex-col gap-2 p-4")}>
      <h2 id="judul-minggu-ini" className={H4}>
        Jadwal sesi minggu ini
      </h2>
      {thisWeek.length === 0 ? (
        <p className="text-sm leading-5 text-[#5c4b50]">Belum ada sesi terkonfirmasi minggu ini.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-[#eadfe2]">
          {thisWeek.map((s) => (
            <ScheduleRow key={s.id} item={s} ended={new Date(s.slot.endsAt).getTime() <= now} />
          ))}
        </ul>
      )}
      <p className="text-sm leading-5 text-[#5c4b50]">
        Jika mentor belum menandai sesi dan tidak ada laporan CS, sesi otomatis Selesai 48 jam setelah jadwal.
      </p>
    </section>
  );
}

function ScheduleRow({ item, ended }: { item: MentorScheduleItem; ended: boolean }) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);

  async function mark(attended: boolean) {
    setBusy(true);
    try {
      await completeSession(item.id, attended);
      await reloadMentor();
      showToast(attended ? "Sesi ditandai selesai." : "Sesi ditandai: pembeli tidak hadir.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Sesi belum bisa ditandai.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="flex flex-col gap-2 py-3">
      <p className="text-base leading-6 font-semibold text-[#1c1316]">{item.buyerName}</p>
      <p className="text-sm leading-5 text-[#5c4b50]">
        {STAGE_LABEL[item.stage]} · {formatSlotRange(item.slot)}
      </p>
      <p className="text-base leading-6 font-semibold text-[#1c1316]">Terkonfirmasi</p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={!ended || busy} onClick={() => void mark(true)} className={BUTTON_SM.primary}>
          Tandai selesai
        </button>
        <button type="button" disabled={!ended || busy} onClick={() => void mark(false)} className={BUTTON_SM.secondary}>
          Pembeli tidak hadir
        </button>
        <button type="button" disabled={busy} onClick={() => setConfirmCancel(true)} className={BUTTON_SM.secondary}>
          Batalkan sesi
        </button>
      </div>
      {!ended && <p className="text-xs leading-4 text-[#7d6a70]">Tandai selesai aktif setelah sesi berakhir.</p>}
      {confirmCancel && <CancelDialog item={item} onClose={() => setConfirmCancel(false)} />}
    </li>
  );
}

function CancelDialog({ item, onClose }: { item: MentorScheduleItem; onClose: () => void }) {
  const { busy, error, run } = useAction(onClose);
  return (
    <MentorDialog
      title="Batalkan sesi?"
      description={`${item.buyerName} · ${STAGE_LABEL[item.stage]} · ${formatSlotRange(item.slot)}. Jatah sesi kembali ke tim dan mereka diberi tahu.`}
      onClose={onClose}
      actions={
        <>
          <button type="button" onClick={onClose} className={BUTTON.ghost}>
            Kembali
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void run(() => cancelSession(item.id), "Sesi dibatalkan. Tim sudah diberi tahu.")}
            className={cn(BUTTON.primary, "disabled:pointer-events-none disabled:opacity-50")}
          >
            {busy ? "Memproses…" : "Batalkan sesi"}
          </button>
        </>
      }
    >
      <ErrorText>{error}</ErrorText>
    </MentorDialog>
  );
}

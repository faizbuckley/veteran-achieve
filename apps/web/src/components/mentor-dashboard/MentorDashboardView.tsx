"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { isExternalMentor } from "@/lib/roles";
import { useState } from "react";
import { showToast, Toaster } from "@/components/profile/Toast";
import { AcceptDialog, ProposeDialog, RejectDialog } from "@/components/mentor-portal/RequestDialogs";
import { QueryBoundary } from "@/components/mentor-portal/parts";
import { reloadMentor, useNow } from "@/hooks/useMentorDashboard";
import { useMentorQuery } from "@/hooks/useMentorQuery";
import {
  CHECKLIST_LABEL,
  DAY,
  STAGE_LABEL,
  completeSession,
  formatDeadline,
  formatRemaining,
  formatRupiah,
  formatSlotRange,
  weekStart,
  type MentorChecklist,
  type OwnMentor,
} from "@/lib/mentor-dashboard";
import { rescheduleSession } from "@/lib/mentor-calendar";
import { TIER_LABEL, formatRating, formatSlot } from "@/lib/mentors";
import { getHistory, getPortalRequests, type PortalRequest } from "@/lib/mentor-portal";
import { cn } from "@/lib/utils";
import { BuyerSessions, CancelReasonDialog } from "./BuyerSessions";
import {
  AcceptanceToggle,
  BUTTON,
  BUTTON_SM,
  Badge,
  BuyerNote,
  CARD,
  EmptyState,
  H4,
  MentorGate,
  MentorHeading,
  StatCard,
} from "./parts";

export function MentorDashboardView() {
  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-5">
      <Toaster />
      <MentorGate>{(data) => <Dashboard data={data} />}</MentorGate>
    </div>
  );
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

const waiting = (item: PortalRequest) => item.state === "MENUNGGU_MENTOR" || item.state === "USULAN_WAKTU";

function Dashboard({ data }: { data: OwnMentor }) {
  const now = useNow();
  const externalMentor = isExternalMentor(useAuth().user);
  const { cards } = data;
  const missing = (Object.keys(data.checklist) as (keyof MentorChecklist)[]).filter((key) => !data.checklist[key]);
  const requestsQuery = useMentorQuery(getPortalRequests);
  const historyQuery = useMentorQuery(getHistory);
  const firstRequest = requestsQuery.state.status === "ready" ? requestsQuery.state.data.find(waiting) : undefined;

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
            {!externalMentor && (
              <Link href="/beranda" className={BUTTON_SM.secondary}>
                Beralih ke mode mahasiswa
              </Link>
            )}
          </>
        }
      />

      <div className="flex flex-wrap gap-2.5">
        <Link href="/notifikasi" className={BUTTON_SM.secondary}>
          Notifikasi mentor
        </Link>
        {missing.length > 0 && (
          <Link
            href="/mentor/lengkapi-profil"
            title={`Belum lengkap: ${missing.map((key) => CHECKLIST_LABEL[key].toLowerCase()).join(", ")}`}
            className={BUTTON_SM.secondary}
          >
            Buka checklist profil
          </Link>
        )}
      </div>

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

      {firstRequest && (
        <BuyerNote author={firstName(firstRequest.buyerName)} note={firstRequest.buyerNote} updatedAt={firstRequest.buyerNoteUpdatedAt} />
      )}

      <QueryBoundary query={requestsQuery}>
        {(requests) => (
          <>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
              <section id="permintaan" aria-labelledby="judul-permintaan" className="flex min-w-0 flex-1 scroll-mt-6 flex-col gap-3">
                <h2 id="judul-permintaan" className={H4}>
                  Permintaan menunggu
                </h2>
                {requests.filter(waiting).length === 0 ? (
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
                  requests
                    .filter(waiting)
                    .map((item) => <RequestCard key={item.id} item={item} data={data} reload={requestsQuery.reload} />)
                )}
              </section>

              <UpcomingSessions requests={requests} />
            </div>

            <QueryBoundary query={historyQuery}>
              {(history) => (
                <BuyerSessions
                  requests={requests}
                  history={history}
                  reload={() => {
                    requestsQuery.reload();
                    historyQuery.reload();
                  }}
                />
              )}
            </QueryBoundary>

            <WeekSchedule
              requests={requests}
              reload={() => {
                requestsQuery.reload();
                historyQuery.reload();
              }}
            />
          </>
        )}
      </QueryBoundary>
    </>
  );
}

type Action = "terima" | "usul" | "tolak" | null;

/** Satu permintaan sesi dari tim. */
function RequestCard({ item, data, reload }: { item: PortalRequest; data: OwnMentor; reload: () => void }) {
  const [dialog, setDialog] = useState<Action>(null);
  const isWaiting = item.state === "MENUNGGU_MENTOR";
  const close = () => setDialog(null);

  return (
    <article className={cn(CARD, "flex flex-col gap-2.5 p-5")}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5 text-sm leading-5">
          <p className="font-semibold text-[#1c1316]">{[item.teamName, item.competitionTitle].filter(Boolean).join(" · ")}</p>
          <p className="text-[#5c4b50]">
            {STAGE_LABEL[item.stage]} · {formatSlot(item.slot.startsAt)} WIB
          </p>
        </div>
        <Badge tone="warn">{isWaiting ? "Menunggu kamu" : "Menunggu tim"}</Badge>
      </div>
      {item.buyerNote?.trim() && <p className="text-sm leading-5 text-[#5c4b50]">Catatan tim: “{item.buyerNote.trim()}”</p>}
      {isWaiting ? (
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
          Kamu mengusulkan {item.proposedStartsAt ? `${formatSlot(item.proposedStartsAt)} WIB` : "waktu lain"}.
          {item.respondBy && ` Tim perlu menjawab sebelum ${formatDeadline(item.respondBy)}.`}
        </p>
      )}

      {dialog === "terima" && <AcceptDialog item={item} hasDefaultLink={data.hasDefaultMeetUrl} onClose={close} onDone={reload} />}
      {dialog === "usul" && <ProposeDialog item={item} mentor={data} onClose={close} onDone={reload} />}
      {dialog === "tolak" && <RejectDialog item={item} onClose={close} onDone={reload} />}
    </article>
  );
}

/** Sesi terdekat yang sudah terkonfirmasi. */
function UpcomingSessions({ requests }: { requests: PortalRequest[] }) {
  const now = useNow();
  const [all, setAll] = useState(false);
  const schedule = requests
    .filter((r) => r.state === "TERKONFIRMASI" && new Date(r.slot.endsAt).getTime() > now)
    .sort((a, b) => new Date(a.slot.startsAt).getTime() - new Date(b.slot.startsAt).getTime());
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
                  {s.teamName} · {STAGE_LABEL[s.stage]}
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

function WeekSchedule({ requests, reload }: { requests: PortalRequest[]; reload: () => void }) {
  const now = useNow();
  const start = weekStart(now);
  const thisWeek = requests
    .filter((r) => {
      const t = new Date(r.slot.startsAt).getTime();
      return r.state === "TERKONFIRMASI" && t >= start && t < start + 7 * DAY;
    })
    .sort((a, b) => new Date(a.slot.startsAt).getTime() - new Date(b.slot.startsAt).getTime());
  const unmarkedIdea = thisWeek.find((s) => s.stage === "IDE" && new Date(s.slot.endsAt).getTime() <= now);
  const [busy, setBusy] = useState(false);

  async function mark(item: PortalRequest, attended: boolean) {
    setBusy(true);
    try {
      await completeSession(item.id, attended);
      await reloadMentor();
      reload();
      showToast(attended ? "Sesi ditandai selesai." : "Sesi ditandai: pembeli tidak hadir.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Sesi belum bisa ditandai.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="judul-minggu-ini" className={cn(CARD, "flex flex-col gap-3 p-4")}>
      <h2 id="judul-minggu-ini" className={H4}>
        Jadwal sesi minggu ini
      </h2>
      {unmarkedIdea && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-base leading-6 font-semibold text-[#1c1316]">Sesi Ideate belum ditandai</p>
          <button type="button" disabled={busy} onClick={() => void mark(unmarkedIdea, true)} className={BUTTON_SM.secondary}>
            Tandai Sesi Ideate selesai
          </button>
        </div>
      )}
      {thisWeek.length === 0 ? (
        <p className="text-sm leading-5 text-[#5c4b50]">Belum ada sesi terkonfirmasi minggu ini.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-[#eadfe2]">
          {thisWeek.map((s) => (
            <ScheduleRow
              key={s.id}
              item={s}
              ended={new Date(s.slot.endsAt).getTime() <= now}
              busy={busy}
              onMark={(attended) => void mark(s, attended)}
              reload={reload}
            />
          ))}
        </ul>
      )}
      <div>
        <Link href="/mentor/honor" className={BUTTON_SM.secondary}>
          Buka rekap honor
        </Link>
      </div>
      <p className="text-sm leading-5 text-[#7d6a70]">
        Jika mentor belum menandai sesi dan tidak ada laporan CS, sesi otomatis Selesai 48 jam setelah jadwal.
      </p>
    </section>
  );
}

function ScheduleRow({
  item,
  ended,
  busy,
  onMark,
  reload,
}: {
  item: PortalRequest;
  ended: boolean;
  busy: boolean;
  onMark: (attended: boolean) => void;
  reload: () => void;
}) {
  const [cancelling, setCancelling] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  // TODO: Connect to backend API when available (jadwal ulang karena mentor berhalangan).
  async function reschedule() {
    setRescheduling(true);
    try {
      await rescheduleSession(item.id);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Belum berhasil. Coba lagi.");
    } finally {
      setRescheduling(false);
    }
  }

  return (
    <li className="flex flex-col gap-2 py-3">
      <p className="text-sm leading-5 text-[#7d6a70]">
        {firstName(item.buyerName)}
        {item.buyerFaculty && ` · ${item.buyerFaculty}`}
      </p>
      <p className="text-sm leading-5 text-[#5c4b50]">
        {STAGE_LABEL[item.stage]} · {formatSlotRange(item.slot)}
      </p>
      <p className="text-base leading-6 font-semibold text-[#1c1316]">{ended ? "Perlu ditandai" : "Terkonfirmasi"}</p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={!ended || busy} onClick={() => onMark(true)} className={BUTTON_SM.primary}>
          Tandai selesai
        </button>
        <button type="button" disabled={!ended || busy} onClick={() => onMark(false)} className={BUTTON_SM.secondary}>
          Pembeli tidak hadir
        </button>
        <button type="button" disabled={ended || busy || rescheduling} onClick={() => void reschedule()} className={BUTTON_SM.secondary}>
          Berhalangan, jadwalkan ulang
        </button>
        <button type="button" disabled={busy} onClick={() => setCancelling(true)} className={BUTTON_SM.secondary}>
          Batalkan sesi
        </button>
      </div>
      {!ended && <p className="text-xs leading-4 text-[#7d6a70]">Tandai selesai aktif setelah sesi berakhir.</p>}
      {cancelling && <CancelReasonDialog item={item} onClose={() => setCancelling(false)} onDone={reload} />}
    </li>
  );
}

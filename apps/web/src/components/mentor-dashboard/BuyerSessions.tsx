"use client";

import { CircleHelp, Clock } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { showToast } from "@/components/profile/Toast";
import { reloadMentor, useNow } from "@/hooks/useMentorDashboard";
import {
  STAGE_LABEL,
  cancelSession,
  completeSession,
  formatDeadline,
  formatSlotRangeShort,
  type SessionStage,
} from "@/lib/mentor-dashboard";
import {
  connectCalendar,
  disconnectCalendar,
  generateMeetLink,
  getCalendarConnection,
  saveMeetLink,
  calendarResultMessage,
  type CalendarConnection,
} from "@/lib/mentor-calendar";
import { formatSlot } from "@/lib/mentors";
import { generateDummyMeetLink, isValidMeetLink, normalizeMeetLink } from "@/lib/meet-link";
import type { HistoryItem, PortalRequest } from "@/lib/mentor-portal";
import { cn } from "@/lib/utils";
import { BUTTON, BUTTON_SM, Badge, CARD, H4, MentorDialog } from "./parts";

const DISABLED = "disabled:pointer-events-none disabled:opacity-50";
const STAGES: SessionStage[] = ["IDE", "REVIEW"];
const STAGE_HINT: Record<SessionStage, string> = {
  IDE: "validasi ide & strategi",
  REVIEW: "cek karya sebelum dikumpulkan",
};
const INPUT =
  "rounded-xl border border-[#eadfe2] bg-white p-3 text-base leading-6 text-[#1c1316] outline-none placeholder:text-[#7d6a70] focus-visible:border-[#9b1b3d] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/20 aria-invalid:border-[#b42318]";

const LINK_ACTION =
  "rounded text-xs leading-4 font-semibold text-[#9b1b3d] underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#9b1b3d]/30";

const hostOf = (url: string) => url.replace(/^https?:\/\//, "");

/** Satu sesi (permintaan, terkonfirmasi, atau riwayat) dalam bentuk seragam. */
type Entry =
  | { kind: "request"; item: PortalRequest }
  | { kind: "done"; item: HistoryItem };

interface Buyer {
  key: string;
  buyerName: string;
  faculty: string | null;
  competition: string | null;
  teamName: string;
  note: string | null;
  sessions: Partial<Record<SessionStage, Entry>>;
}

/** Kelompokkan sesi per pembeli. Pembeli yang kedua sesinya sudah selesai tidak dapat kartu. */
function groupBuyers(requests: PortalRequest[], history: HistoryItem[]) {
  const map = new Map<string, Buyer>();
  const place = (entry: Entry) => {
    const item = entry.item;
    const key = `${item.buyerName}|${item.teamName}|${item.competitionTitle ?? ""}`;
    const buyer =
      map.get(key) ??
      ({
        key,
        buyerName: item.buyerName,
        faculty: item.buyerFaculty,
        competition: item.competitionTitle,
        teamName: item.teamName,
        note: item.buyerNote,
        sessions: {},
      } satisfies Buyer);
    buyer.sessions[item.stage] = entry;
    map.set(key, buyer);
  };
  requests.forEach((item) => place({ kind: "request", item }));
  history.forEach((item) => {
    const key = `${item.buyerName}|${item.teamName}|${item.competitionTitle ?? ""}`;
    // Riwayat tidak menimpa sesi yang masih berjalan pada tahap yang sama.
    if (map.get(key)?.sessions[item.stage]) return;
    place({ kind: "done", item });
  });
  const all = [...map.values()];
  const finished = all.filter((b) => STAGES.every((s) => b.sessions[s]?.kind === "done"));
  return { active: all.filter((b) => !finished.includes(b)), finished: finished.length };
}

/** Status Google Calendar mentor, plus kabar hasil setelah kembali dari halaman izin Google. */
function useCalendar() {
  const [state, setState] = useState<CalendarConnection | null>(null);
  useEffect(() => {
    let live = true;
    const message = calendarResultMessage();
    if (message) showToast(message);
    void getCalendarConnection().then((value) => live && setState(value));
    return () => {
      live = false;
    };
  }, []);
  return { state, setState };
}

async function attempt(action: () => Promise<unknown>, success: string) {
  try {
    await action();
    showToast(success);
    return true;
  } catch (error) {
    showToast(error instanceof Error ? error.message : "Belum berhasil. Coba lagi.");
    return false;
  }
}

export function BuyerSessions({
  requests,
  history,
  reload,
}: {
  requests: PortalRequest[];
  history: HistoryItem[];
  reload: () => void;
}) {
  const { active, finished } = useMemo(() => groupBuyers(requests, history), [requests, history]);
  const { state: calendar, setState: setCalendar } = useCalendar();
  const [meetReady, setMeetReady] = useState<{ item: PortalRequest; link: string } | null>(null);

  async function connect() {
    try {
      setCalendar(await connectCalendar());
      showToast("Google Calendar tersambung. Sekarang kamu bisa generate link Meet.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Belum berhasil. Coba lagi.");
    }
  }

  async function disconnect() {
    if (await attempt(disconnectCalendar, "Google Calendar diputus. Link yang sudah dibuat tetap berlaku.")) {
      setCalendar({ connected: false, email: null });
    }
  }

  return (
    <section aria-labelledby="judul-per-pembeli" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="judul-per-pembeli" className={H4}>
          Sesi per pembeli
        </h2>
        <p className="text-sm leading-5 text-[#7d6a70]">Status, jadwal, dan link meeting kedua sesi untuk setiap pembeli Sesi Mentoring.</p>
      </div>

      <CalendarCard calendar={calendar} onConnect={connect} onDisconnect={disconnect} />

      {active.length === 0 ? (
        <p className={cn(CARD, "px-5 py-4 text-sm leading-5 text-[#5c4b50]")}>Belum ada pembeli yang meminta sesi denganmu.</p>
      ) : (
        active.map((buyer) => (
          <BuyerCard
            key={buyer.key}
            buyer={buyer}
            calendar={calendar}
            reload={reload}
            onMeetReady={(item, link) => {
              setMeetReady({ item, link });
              void reloadMentor();
              reload();
            }}
          />
        ))
      )}

      {finished > 0 && (
        <div>
          <Link href="/mentor/riwayat" className={BUTTON.secondary}>
            Lihat riwayat ({finished} pembeli)
          </Link>
        </div>
      )}

      {meetReady && <MeetReadyDialog {...meetReady} onClose={() => setMeetReady(null)} />}
    </section>
  );
}

function CalendarCard({
  calendar,
  onConnect,
  onDisconnect,
}: {
  calendar: CalendarConnection | null;
  onConnect: () => Promise<void>;
  onDisconnect: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  if (!calendar) return null;

  async function toggle() {
    setBusy(true);
    await (calendar?.connected ? onDisconnect() : onConnect());
    setBusy(false);
  }

  return (
    <div className={cn(CARD, "flex flex-wrap items-center justify-between gap-3 px-5 py-4")}>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="text-base leading-6 font-semibold text-[#1c1316]">
          {calendar.connected ? "Google Calendar tersambung" : "Google Calendar belum tersambung"}
        </p>
        <p className="text-sm leading-5 text-[#7d6a70]">
          {calendar.connected
            ? `${calendar.email ?? "Akun Google"} · link Meet bisa dibuat otomatis lewat tombol Generate di kartu sesi.`
            : "Sambungkan sekali kalau kamu ingin membuat link Meet otomatis dari kalendermu."}
        </p>
      </div>
      <button type="button" disabled={busy} onClick={() => void toggle()} className={cn(BUTTON_SM.secondary, DISABLED)}>
        {calendar.connected ? "Putuskan" : "Sambungkan"}
      </button>
    </div>
  );
}

function BuyerCard({
  buyer,
  calendar,
  reload,
  onMeetReady,
}: {
  buyer: Buyer;
  calendar: CalendarConnection | null;
  reload: () => void;
  onMeetReady: (item: PortalRequest, link: string) => void;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-[#eadfe2] bg-[#fdf0f3]/60 p-5">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#7a1530] text-base leading-6 font-semibold text-white"
        >
          {buyer.buyerName.trim().charAt(0).toUpperCase()}
        </span>
        <div className="flex min-w-0 flex-col text-sm leading-5">
          <p className="font-semibold text-[#1c1316]">{buyer.buyerName}</p>
          <p className="text-[#7d6a70]">{[buyer.faculty, buyer.competition].filter(Boolean).join(" · ") || buyer.teamName}</p>
        </div>
      </div>
      {!buyer.note?.trim() && <p className="text-sm leading-5 text-[#1c1316]">Catatan pembeli: Belum ada catatan.</p>}
      {buyer.note?.trim() && <p className="text-sm leading-5 text-[#1c1316]">Catatan pembeli: “{buyer.note.trim()}”</p>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {STAGES.map((stage) => (
          <SessionCard
            key={stage}
            stage={stage}
            entry={buyer.sessions[stage]}
            calendar={calendar}
            reload={reload}
            onMeetReady={onMeetReady}
          />
        ))}
      </div>
    </article>
  );
}

type Tone = "default" | "warn";

function Note({ tone = "default", icon, title, children }: { tone?: Tone; icon: "help" | "clock"; title: string; children: ReactNode }) {
  const Icon = icon === "clock" ? Clock : CircleHelp;
  return (
    <div
      className={cn(
        "relative flex items-start gap-3 overflow-hidden rounded-xl border py-3 pr-4 pl-5",
        tone === "warn" ? "border-[#ebc55c] bg-[#fff6db]" : "border-[#eadfe2] bg-white",
      )}
    >
      <span aria-hidden="true" className={cn("absolute inset-y-0 left-0 w-1", tone === "warn" ? "bg-[#ebc55c]" : "bg-[#9b1b3d]")} />
      <Icon aria-hidden="true" className={cn("mt-0.5 size-5 shrink-0", tone === "warn" ? "text-[#6b4b00]" : "text-[#9b1b3d]")} strokeWidth={1.8} />
      <div className={cn("flex min-w-0 flex-col text-sm leading-5", tone === "warn" ? "text-[#4a3500]" : "text-[#1c1316]")}>
        <p className="font-semibold">{title}</p>
        <p>{children}</p>
      </div>
    </div>
  );
}

function SessionCard({
  stage,
  entry,
  calendar,
  reload,
  onMeetReady,
}: {
  stage: SessionStage;
  entry: Entry | undefined;
  calendar: CalendarConnection | null;
  reload: () => void;
  onMeetReady: (item: PortalRequest, link: string) => void;
}) {
  const now = useNow();
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<"link" | "batal" | null>(null);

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

  async function generate(item: PortalRequest) {
    setBusy(true);
    try {
      onMeetReady(item, await generateMeetLink(item.id));
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Belum berhasil. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  let badge: ReactNode = <Badge tone="neutral">Belum dijadwalkan</Badge>;
  let body: ReactNode = (
    <Note icon="help" title="Pembeli belum memilih slot">
      {stage === "REVIEW"
        ? "Sesi Review terbuka setelah pembeli mengajukan Sesi Ideate. Permintaannya akan muncul di Permintaan menunggu."
        : "Permintaannya akan muncul di Permintaan menunggu setelah pembeli memilih slot."}
    </Note>
  );
  let actions: ReactNode = null;
  let footnote: string | null = null;

  if (entry?.kind === "done") {
    const done = entry.item;
    badge = <Badge tone={done.state === "SELESAI" ? "brand" : "neutral"}>{done.state === "SELESAI" ? "Selesai" : "Hangus"}</Badge>;
    body = (
      <Note icon="help" title={done.state === "SELESAI" ? "Sesi selesai" : "Pembeli tidak hadir"}>
        {formatSlot(done.slot.startsAt)} WIB. Honor masuk ke rekap mingguan.
      </Note>
    );
  } else if (entry) {
    const item = entry.item;
    const range = formatSlotRangeShort(item.slot);
    if (item.state === "MENUNGGU_MENTOR") {
      badge = <Badge tone="warn">Menunggu kamu</Badge>;
      body = (
        <Note tone="warn" icon="clock" title={`Diminta · ${formatSlot(item.slot.startsAt)} WIB`}>
          {item.respondBy ? `Respons sebelum ${formatDeadline(item.respondBy)}. ` : ""}Link meeting bisa kamu isi saat menerima atau di-generate setelahnya.
        </Note>
      );
      actions = (
        <Link href="/mentor/permintaan" className={BUTTON.secondary}>
          Tinjau permintaan
        </Link>
      );
    } else if (item.state === "USULAN_WAKTU") {
      badge = <Badge tone="neutral">Menunggu pembeli</Badge>;
      body = (
        <Note icon="help" title="Kamu mengusulkan waktu lain">
          {item.proposedStartsAt ? `${formatSlot(item.proposedStartsAt)} WIB. ` : ""}Menunggu pembeli menerima usulan.
        </Note>
      );
    } else if (new Date(item.slot.endsAt).getTime() <= now) {
      badge = <Badge tone="warn">Perlu ditandai</Badge>;
      body = (
        <Note tone="warn" icon="clock" title={range}>
          Jadwal sudah lewat. Tandai hasil sesinya untuk rekap honor.
        </Note>
      );
      actions = (
        <>
          <button type="button" disabled={busy} onClick={() => void mark(item, true)} className={cn(BUTTON.primary, DISABLED)}>
            Tandai selesai
          </button>
          <button type="button" disabled={busy} onClick={() => void mark(item, false)} className={cn(BUTTON.secondary, DISABLED)}>
            Pembeli tidak hadir
          </button>
        </>
      );
      footnote = "Jika tidak ditandai, sesi otomatis Selesai 48 jam setelah jadwal.";
    } else {
      badge = <Badge tone="brand">Terkonfirmasi</Badge>;
      body = (
        <Note icon="help" title={range}>
          {item.meetUrl ? `Link meeting: ${hostOf(item.meetUrl)}` : <span className="text-[#7d6a70]">Link meeting belum diatur</span>}
        </Note>
      );
      actions = (
        <>
          {item.meetUrl ? (
            <>
              <a href={item.meetUrl} target="_blank" rel="noopener noreferrer" className={BUTTON.primary}>
                Gabung meeting
              </a>
              <button type="button" onClick={() => setDialog("link")} className={BUTTON.ghost}>
                Reset link
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setDialog("link")} className={BUTTON.primary}>
                Atur link meeting
              </button>
              {calendar?.connected && (
                <button type="button" disabled={busy} onClick={() => void generate(item)} className={cn(BUTTON.ghost, DISABLED)}>
                  Generate link Meet
                </button>
              )}
            </>
          )}
          <button type="button" onClick={() => setDialog("batal")} className={BUTTON.ghost}>
            Batalkan sesi
          </button>
        </>
      );
      footnote = "Jadwal sudah tetap. Kalau kamu membatalkan, tulis alasannya: pembeli dikabari, jatah sesinya kembali, dan slot dibuka lagi.";
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#eadfe2] bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className={H4}>{STAGE_LABEL[stage]}</h3>
          <p className="text-sm leading-5 text-[#7d6a70]">60 menit · online · {STAGE_HINT[stage]}</p>
        </div>
        {badge}
      </div>
      {body}
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      {footnote && <p className="text-xs leading-4 font-medium text-[#7d6a70]">{footnote}</p>}

      {entry?.kind === "request" && dialog === "link" && (
        <ManualLinkDialog item={entry.item} onClose={() => setDialog(null)} onDone={reload} />
      )}
      {entry?.kind === "request" && dialog === "batal" && (
        <CancelReasonDialog item={entry.item} onClose={() => setDialog(null)} onDone={reload} />
      )}
    </div>
  );
}

/** Isi atau reset link meeting untuk sesi terkonfirmasi (PUT /mentor-sessions/:id/meet-url). */
function ManualLinkDialog({ item, onClose, onDone }: { item: PortalRequest; onClose: () => void; onDone: () => void }) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const editing = Boolean(item.meetUrl);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const normalized = normalizeMeetLink(link);
  const invalid = normalized !== "" && !isValidMeetLink(normalized);
  const unchanged = editing && normalized === normalizeMeetLink(item.meetUrl ?? "");

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await saveMeetLink(item.id, normalized);
      await reloadMentor();
      onDone();
      showToast("Link meeting tersimpan dan dikabarkan ke pembeli.");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Belum berhasil. Coba lagi.");
      setBusy(false);
    }
  }

  return (
    <MentorDialog
      title={editing ? "Reset link meeting" : "Isi link meeting"}
      description={`${STAGE_LABEL[item.stage]} · ${item.buyerName} · ${formatSlot(item.slot.startsAt)} WIB`}
      onClose={onClose}
      actions={
        <>
          <button type="button" onClick={onClose} className={BUTTON.ghost}>
            Batal
          </button>
          <button
            type="button"
            disabled={busy || normalized === "" || invalid || unchanged}
            onClick={() => void save()}
            className={cn(BUTTON.primary, DISABLED)}
          >
            {busy ? "Menyimpan…" : "Simpan link"}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <label htmlFor={inputId} className="text-sm leading-5 font-semibold text-[#1c1316]">
            Link Google Meet *
          </label>
          <button type="button" onClick={() => setLink(generateDummyMeetLink())} className={LINK_ACTION}>
            Generate link
          </button>
        </div>
        <input
          id={inputId}
          type="text"
          inputMode="url"
          autoComplete="off"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          onBlur={() => setLink(normalized)}
          placeholder="https://meet.google.com/…"
          aria-invalid={invalid}
          aria-describedby={hintId}
          className={INPUT}
        />
        <span id={hintId} className={cn("text-xs leading-4 font-medium", invalid ? "text-[#b42318]" : "text-[#7d6a70]")}>
          {invalid
            ? "Format harus berupa link Google Meet yang valid, contoh: https://meet.google.com/abc-defg-hij"
            : "Contoh: https://meet.google.com/abc-defg-hij. Link dikabarkan ke pembeli setelah disimpan."}
        </span>
      </div>
      {error && (
        <p role="alert" className="text-sm leading-5 font-medium text-[#b42318]">
          {error}
        </p>
      )}
    </MentorDialog>
  );
}

const REASON_MIN = 3;
const REASON_MAX = 300;

/** Batalkan sesi terkonfirmasi dengan alasan yang dikirim ke pembeli (POST /mentor-sessions/:id/cancel). */
export function CancelReasonDialog({
  item,
  onClose,
  onDone,
}: {
  item: Pick<PortalRequest, "id" | "stage" | "buyerName" | "slot">;
  onClose: () => void;
  onDone: () => void;
}) {
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = reason.trim();
  const invalid = trimmed.length < REASON_MIN;

  async function cancel() {
    setTouched(true);
    if (invalid) return;
    setBusy(true);
    setError(null);
    try {
      await cancelSession(item.id, trimmed);
      await reloadMentor();
      onDone();
      showToast("Sesi dibatalkan. Pembeli sudah dikabari alasannya.");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Belum berhasil. Coba lagi.");
      setBusy(false);
    }
  }

  return (
    <MentorDialog
      title={`Batalkan ${STAGE_LABEL[item.stage]}?`}
      description={`${item.buyerName} · ${formatSlot(item.slot.startsAt)} WIB`}
      onClose={onClose}
      actions={
        <>
          <button type="button" onClick={onClose} className={BUTTON.ghost}>
            Kembali
          </button>
          <button type="button" disabled={busy} onClick={() => void cancel()} className={cn(BUTTON.primary, DISABLED)}>
            {busy ? "Memproses…" : "Batalkan sesi"}
          </button>
        </>
      }
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-sm leading-5 font-semibold text-[#1c1316]">Alasan untuk pembeli *</span>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          onBlur={() => setTouched(true)}
          maxLength={REASON_MAX}
          rows={4}
          aria-invalid={touched && invalid}
          className={cn(INPUT, "min-h-24 resize-y")}
        />
        <span className={cn("text-xs leading-4 font-medium", touched && invalid ? "text-[#b42318]" : "text-[#7d6a70]")}>
          {touched && invalid
            ? `Tulis alasan minimal ${REASON_MIN} karakter.`
            : "Alasan dikirim ke pembeli. Jatah sesinya kembali dan slot ini dibuka lagi."}
        </span>
      </label>
      {error && (
        <p role="alert" className="text-sm leading-5 font-medium text-[#b42318]">
          {error}
        </p>
      )}
    </MentorDialog>
  );
}

/** Ringkasan setelah link Meet dibuat otomatis. */
function MeetReadyDialog({ item, link, onClose }: { item: PortalRequest; link: string; onClose: () => void }) {
  return (
    <MentorDialog
      title="Link Meet siap"
      description={`${STAGE_LABEL[item.stage]} · ${item.buyerName}`}
      onClose={onClose}
      actions={
        <button type="button" onClick={onClose} className={BUTTON.primary}>
          OK
        </button>
      }
    >
      <div className="flex flex-col gap-3 rounded-xl border border-[#eadfe2] p-4">
        <div className="flex flex-col gap-0.5">
          <p className="text-sm leading-5 font-semibold text-[#1c1316]">Jadwal</p>
          <p className="text-base leading-6 text-[#1c1316]">{formatSlotRangeShort(item.slot)}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-sm leading-5 font-semibold text-[#1c1316]">Link Google Meet</p>
            <p className="truncate text-base leading-6 text-[#cf2a56]">{hostOf(link)}</p>
          </div>
          <button
            type="button"
            onClick={() => void navigator.clipboard.writeText(link).then(() => showToast("Link tersalin."), () => showToast("Link belum bisa disalin."))}
            className={BUTTON_SM.secondary}
          >
            Salin
          </button>
        </div>
      </div>
      <p className="text-sm leading-5 text-[#7d6a70]">Pembeli sudah dikabari lewat notifikasi. Event sesi juga tersimpan di Google Calendar kamu.</p>
    </MentorDialog>
  );
}

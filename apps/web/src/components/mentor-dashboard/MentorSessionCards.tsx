"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, CalendarClock, CircleAlert, CircleHelp, Clock, Copy, Video } from "lucide-react";
import { showToast } from "@/components/profile/Toast";
import { Alert, Badge, CAPTION, CARD_BOX } from "@/components/mentoring/parts";
import { dateLabel, deadlineLabel, rangeLabel, startLabel } from "@/components/mentoring/time";
import { reloadMentor, useNow } from "@/hooks/useMentorDashboard";
import { ApiError } from "@/lib/lobbies";
import {
  calendarConnectUrl,
  completeSession,
  disconnectCalendar,
  generateMeet,
  setSessionMeetUrl,
  type GeneratedMeet,
  type MentorBuyer,
  type MentorBuyerSession,
  type SessionStage,
} from "@/lib/mentor-dashboard";
import { cn } from "@/lib/utils";
import { BUTTON, BUTTON_SM, H4, MentorDialog } from "./parts";

type Calendar = { connected: boolean; email: string | null };

/** Judul kartu sama dengan sisi pembeli di /mentoring. */
const STAGE_COPY: Record<SessionStage, { title: string; subtitle: string; number: 1 | 2 }> = {
  IDE: { title: "Sesi Ideate", subtitle: "60 menit · online · validasi ide & strategi", number: 1 },
  REVIEW: { title: "Sesi Review", subtitle: "60 menit · online · cek karya sebelum dikumpulkan", number: 2 },
};

const STAGES: SessionStage[] = ["IDE", "REVIEW"];
const DISABLED = "disabled:pointer-events-none disabled:opacity-60";
const LINK = "font-semibold text-[#9b1b3d] underline-offset-2 hover:underline";

const isHttpsLink = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.pathname.length > 1;
  } catch {
    return false;
  }
};

/** Semua sesi per pembeli, dalam kartu yang sama dengan sisi pembeli (FR-84). */
export function MentorSessionCards({ buyers, calendar }: { buyers: MentorBuyer[]; calendar: Calendar }) {
  const [showHistory, setShowHistory] = useState(false);
  const active = buyers.filter((b) => b.status === "ACTIVE");
  const history = buyers.filter((b) => b.status !== "ACTIVE");

  return (
    <section id="sesi-pembeli" aria-labelledby="judul-sesi-pembeli" className="flex scroll-mt-6 flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h2 id="judul-sesi-pembeli" className={H4}>
          Sesi per pembeli
        </h2>
        <p className="text-sm leading-5 text-[#5c4b50]">
          Status, jadwal, dan link meeting kedua sesi untuk setiap pembeli Sesi Mentoring.
        </p>
      </div>

      <CalendarBar calendar={calendar} />

      {active.length === 0 ? (
        <div className={cn(CARD_BOX, "p-5 text-sm leading-5 text-[#5c4b50]")}>
          Belum ada pembeli aktif. Kartu sesi muncul di sini setelah pembayaran Sesi Mentoring berhasil.
        </div>
      ) : (
        active.map((buyer) => <BuyerBlock key={buyer.mentoringId} buyer={buyer} calendar={calendar} />)
      )}

      {history.length > 0 && (
        <>
          <div>
            <button type="button" onClick={() => setShowHistory((v) => !v)} className={BUTTON_SM.secondary}>
              {showHistory ? "Sembunyikan riwayat" : `Lihat riwayat (${history.length} pembeli)`}
            </button>
          </div>
          {showHistory && history.map((buyer) => <BuyerBlock key={buyer.mentoringId} buyer={buyer} calendar={calendar} />)}
        </>
      )}
    </section>
  );
}

function BuyerBlock({ buyer, calendar }: { buyer: MentorBuyer; calendar: Calendar }) {
  const meta = [buyer.buyerFaculty, buyer.competition ?? "Tanpa lomba"].filter(Boolean).join(" · ");
  const hasIde = buyer.sessions.some((s) => s.stage === "IDE");
  const note = buyer.buyerNote?.trim();

  return (
    <article
      aria-label={`Sesi ${buyer.buyerName}`}
      className="flex flex-col gap-3 rounded-2xl border border-[#eadfe2] bg-[#fbf7f7] p-4"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#9b1b3d] text-base font-semibold text-white"
        >
          {buyer.buyerName.trim().charAt(0).toUpperCase() || "?"}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm leading-5">
          <p className="font-semibold text-[#1c1316]">{buyer.buyerName}</p>
          <p className="text-[#5c4b50]">{meta}</p>
        </div>
        {buyer.status !== "ACTIVE" && (
          <Badge tone="neutral">{buyer.status === "COMPLETED" ? "Paket selesai" : "Paket hangus"}</Badge>
        )}
      </div>
      <p className="text-sm leading-5 text-[#5c4b50]">
        <span className="font-semibold text-[#1c1316]">Catatan pembeli: </span>
        {note ? `“${note}”` : "Belum ada catatan."}
      </p>
      <div className="grid gap-3 lg:grid-cols-2">
        {STAGES.map((stage) => (
          <MentorSessionCard
            key={stage}
            stage={stage}
            session={buyer.sessions.find((s) => s.stage === stage)}
            buyer={buyer}
            hasIdeSession={hasIde}
            calendar={calendar}
          />
        ))}
      </div>
    </article>
  );
}

function MentorSessionCard({
  stage,
  session,
  buyer,
  hasIdeSession,
  calendar,
}: {
  stage: SessionStage;
  session: MentorBuyerSession | undefined;
  buyer: MentorBuyer;
  hasIdeSession: boolean;
  calendar: Calendar;
}) {
  const copy = STAGE_COPY[stage];
  const now = useNow();

  const card = (badge: React.ReactNode, children: React.ReactNode) => (
    <div role="group" aria-label={`${copy.title} ${buyer.buyerName}`} className={cn(CARD_BOX, "flex w-full flex-col gap-3.5 p-5")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="text-xl leading-7 font-medium text-[#1c1316]">{copy.title}</h3>
          <p className="text-sm leading-5 text-[#5c4b50]">{copy.subtitle}</p>
        </div>
        {badge}
      </div>
      {children}
    </div>
  );

  // ---------- Belum ada permintaan ----------
  if (!session) {
    if (buyer.status !== "ACTIVE") {
      return card(
        <Badge tone="neutral">Tidak dipakai</Badge>,
        <p className="text-sm leading-5 text-[#5c4b50]">Pembeli tidak memesan sesi ini sebelum batas pemesanan.</p>,
      );
    }
    return card(
      <Badge tone="neutral">Belum dijadwalkan</Badge>,
      <Alert icon={CalendarClock} accent="muted" title="Pembeli belum memilih slot">
        {stage === "REVIEW" && !hasIdeSession
          ? "Sesi 2 bisa dipesan setelah pembeli mengajukan Sesi 1. "
          : "Permintaan akan muncul di Permintaan menunggu. "}
        {buyer.messageDeadline ? `Batas pemesanan ${deadlineLabel(buyer.messageDeadline)}.` : ""}
      </Alert>,
    );
  }

  const { slot } = session;

  // ---------- Menunggu respons mentor ----------
  if (session.state === "MENUNGGU_MENTOR") {
    return card(
      <Badge tone="warn">Menunggu kamu</Badge>,
      <>
        <Alert icon={Clock} accent="warn" title={`Diminta · ${startLabel(slot.startsAt)}`}>
          {session.respondBy ? `Respons sebelum ${deadlineLabel(session.respondBy)}. ` : ""}
          Link meeting kamu isi saat menerima permintaan.
        </Alert>
        <div className="flex flex-wrap gap-2.5">
          <a href="#permintaan" className={BUTTON.secondary}>
            Tinjau permintaan
          </a>
        </div>
      </>,
    );
  }

  // ---------- Usulan waktu lain ----------
  if (session.state === "USULAN_WAKTU") {
    return card(
      <Badge tone="cream">Menunggu pembeli</Badge>,
      <Alert icon={CircleHelp} accent="brand" title="Kamu mengusulkan waktu lain">
        Permintaan awal {startLabel(slot.startsAt)}. Pembeli perlu menjawab
        {session.respondBy ? ` sebelum ${deadlineLabel(session.respondBy)}` : ""}.
      </Alert>,
    );
  }

  // ---------- Terkonfirmasi ----------
  if (session.state === "TERKONFIRMASI") {
    const ended = now > 0 && new Date(slot.endsAt).getTime() <= now;
    return card(<Badge tone="brand">Terkonfirmasi</Badge>, <ConfirmedBody session={session} ended={ended} calendar={calendar} title={`${copy.title} · ${buyer.buyerName}`} />);
  }

  // ---------- Pembeli tidak hadir ----------
  if (session.state === "HANGUS") {
    return card(
      <Badge tone="neutral">Hangus</Badge>,
      <Alert icon={CircleAlert} accent="muted" title="Pembeli tidak hadir">
        Sesi {dateLabel(slot.startsAt)} ditandai tidak dihadiri. Honor tetap dihitung.
      </Alert>,
    );
  }

  // ---------- Selesai ----------
  return card(
    <Badge tone="neutral">Selesai</Badge>,
    <>
      <p className="text-sm leading-5 text-[#5c4b50]">Sesi selesai · {dateLabel(slot.startsAt)} · 60 menit</p>
      <p className="text-sm leading-5 font-semibold text-[#1c1316]">
        {session.rating !== null ? `Rating dari pembeli: ★ ${session.rating} dari 5` : "Pembeli belum memberi ulasan"}
      </p>
    </>,
  );
}

function ConfirmedBody({
  session,
  ended,
  calendar,
  title,
}: {
  session: MentorBuyerSession;
  ended: boolean;
  calendar: Calendar;
  title: string;
}) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState<GeneratedMeet | null>(null);

  async function generate() {
    setGenerating(true);
    try {
      setGenerated(await generateMeet(session.id));
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Link Meet belum berhasil dibuat.");
      if (error instanceof ApiError && (error.code === "CALENDAR_RECONNECT" || error.code === "CALENDAR_NOT_CONNECTED")) {
        await reloadMentor();
      }
    } finally {
      setGenerating(false);
    }
  }
  const { meetUrl, slot } = session;

  async function mark(attended: boolean) {
    setBusy(true);
    try {
      await completeSession(session.id, attended);
      await reloadMentor();
      showToast(attended ? "Sesi ditandai selesai." : "Sesi ditandai: pembeli tidak hadir.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Sesi belum bisa ditandai.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Alert icon={Video} accent="brand" title={rangeLabel(slot)}>
        {meetUrl ? (
          <>
            Link meeting:{" "}
            <a href={meetUrl} target="_blank" rel="noreferrer" className={LINK}>
              {meetUrl.replace(/^https?:\/\//, "")}
            </a>
          </>
        ) : calendar.connected ? (
          "Link meeting belum dibuat. Generate link Google Meet dari kalendermu supaya pembeli bisa bergabung."
        ) : (
          "Link meeting belum ada. Sambungkan Google Calendar untuk membuat link Meet otomatis, atau isi manual."
        )}
      </Alert>

      {editing ? (
        <MeetUrlForm session={session} onDone={() => setEditing(false)} />
      ) : ended ? (
        <>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" disabled={busy} onClick={() => void mark(true)} className={cn(BUTTON.primary, DISABLED)}>
              Tandai selesai
            </button>
            <button type="button" disabled={busy} onClick={() => void mark(false)} className={cn(BUTTON.secondary, DISABLED)}>
              Pembeli tidak hadir
            </button>
          </div>
          <p className={CAPTION}>Jika tidak ditandai, sesi otomatis Selesai 48 jam setelah jadwal.</p>
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2.5">
            {meetUrl ? (
              <>
                <a href={meetUrl} target="_blank" rel="noreferrer" className={BUTTON.primary}>
                  Gabung meeting
                </a>
                <button type="button" onClick={() => setEditing(true)} className={BUTTON.ghost}>
                  Ganti link
                </button>
              </>
            ) : (
              <>
                {calendar.connected ? (
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => void generate()}
                    className={cn(BUTTON.primary, DISABLED)}
                  >
                    <Video aria-hidden="true" className="mr-2 size-5" />
                    {generating ? "Membuat link…" : "Generate link Meet"}
                  </button>
                ) : (
                  <a href={calendarConnectUrl()} className={BUTTON.primary}>
                    Sambungkan Google Calendar
                  </a>
                )}
                <button type="button" disabled={generating} onClick={() => setEditing(true)} className={cn(BUTTON.ghost, DISABLED)}>
                  Isi manual
                </button>
              </>
            )}
          </div>
          <p className={CAPTION}>
            Jadwal sudah tetap. Kalau kamu membatalkan, jatah sesi kembali ke pembeli dan slotnya dibuka lagi.
          </p>
        </>
      )}

      {generated && (
        <MeetDialog
          title={title}
          meet={generated}
          onClose={() => {
            setGenerated(null);
            void reloadMentor();
          }}
        />
      )}
    </>
  );
}

/** Pop up detail link sesi setelah generate. Kartu diperbarui setelah OK. */
function MeetDialog({ title, meet, onClose }: { title: string; meet: GeneratedMeet; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(meet.meetUrl);
      setCopied(true);
    } catch {
      showToast("Link belum tersalin. Salin manual dari kotak di atas.");
    }
  }

  return (
    <MentorDialog
      title="Link Meet siap"
      description={title}
      onClose={onClose}
      actions={
        <button type="button" onClick={onClose} className={BUTTON.primary}>
          OK
        </button>
      }
    >
      <div className="flex flex-col gap-3 rounded-2xl border border-[#eadfe2] p-4 text-sm leading-5">
        <div className="flex items-start gap-3">
          <CalendarCheck aria-hidden="true" className="size-5 shrink-0 text-[#9b1b3d]" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="font-semibold text-[#1c1316]">Jadwal</p>
            <p className="text-[#5c4b50]">{rangeLabel(meet.slot)}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Video aria-hidden="true" className="size-5 shrink-0 text-[#9b1b3d]" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="font-semibold text-[#1c1316]">Link Google Meet</p>
            <a href={meet.meetUrl} target="_blank" rel="noreferrer" className={cn(LINK, "break-all")}>
              {meet.meetUrl.replace(/^https?:\/\//, "")}
            </a>
          </div>
          <button type="button" onClick={() => void copy()} className={cn(BUTTON_SM.secondary, "shrink-0 gap-1.5")}>
            <Copy aria-hidden="true" className="size-4" />
            {copied ? "Tersalin" : "Salin"}
          </button>
        </div>
      </div>
      <p className="text-sm leading-5 text-[#5c4b50]">
        {meet.reused
          ? "Link ini sudah dibuat sebelumnya dan tetap dipakai."
          : "Pembeli sudah dikabari lewat notifikasi. Event sesi juga tersimpan di Google Calendar kamu."}
      </p>
    </MentorDialog>
  );
}

const CALENDAR_RESULT: Record<string, string> = {
  connected: "Google Calendar tersambung. Sekarang kamu bisa generate link Meet.",
  denied: "Izin Google Calendar dibatalkan. Kamu tetap bisa isi link manual.",
  scope_missing: "Centang izin kalender di layar Google supaya link Meet bisa dibuat.",
};

/** Status sambungan Google Calendar + hasil kembali dari layar izin Google. */
function CalendarBar({ calendar }: { calendar: Calendar }) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    const result = url.searchParams.get("calendar");
    if (!result) return;
    showToast(CALENDAR_RESULT[result] ?? "Google Calendar belum tersambung. Coba lagi, atau isi link manual.");
    url.searchParams.delete("calendar");
    window.history.replaceState(null, "", url.toString());
  }, []);

  async function disconnect() {
    setBusy(true);
    try {
      await disconnectCalendar();
      await reloadMentor();
      showToast("Google Calendar diputus. Link yang sudah dibuat tetap berlaku.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Belum bisa memutus Google Calendar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn(CARD_BOX, "flex flex-wrap items-center gap-3 px-4 py-3")}>
      <CalendarCheck aria-hidden="true" className={cn("size-5 shrink-0", calendar.connected ? "text-[#9b1b3d]" : "text-[#7d6a70]")} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm leading-5">
        <p className="font-semibold text-[#1c1316]">
          {calendar.connected ? "Google Calendar tersambung" : "Google Calendar belum tersambung"}
        </p>
        <p className="break-words text-[#5c4b50]">
          {calendar.connected
            ? `${calendar.email} · link Meet dibuat otomatis lewat tombol Generate di kartu sesi.`
            : "Sambungkan sekali supaya tombol Generate link Meet bisa membuat link di kalendermu."}
        </p>
      </div>
      {calendar.connected ? (
        <button type="button" disabled={busy} onClick={() => void disconnect()} className={BUTTON_SM.secondary}>
          {busy ? "Memutus…" : "Putuskan"}
        </button>
      ) : (
        <a href={calendarConnectUrl()} className={BUTTON_SM.primary}>
          Sambungkan
        </a>
      )}
    </div>
  );
}

function MeetUrlForm({ session, onDone }: { session: MentorBuyerSession; onDone: () => void }) {
  const [value, setValue] = useState(session.meetUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = value.trim();
  const invalid = trimmed !== "" && !isHttpsLink(trimmed);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await setSessionMeetUrl(session.id, trimmed);
      await reloadMentor();
      showToast("Link meeting tersimpan dan dikabarkan ke pembeli.");
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Link belum tersimpan. Coba lagi.");
      setBusy(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (trimmed && !invalid) void save();
      }}
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-sm leading-5 font-semibold">Link meeting</span>
        <input
          type="url"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="https://meet.google.com/…"
          aria-invalid={invalid}
          autoFocus
          className="min-h-12 rounded-xl border border-[#eadfe2] bg-white px-4 text-sm outline-none focus-visible:border-[#9b1b3d] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/20 aria-invalid:border-[#b42318]"
        />
        {invalid && (
          <span className="text-xs leading-4 text-[#b42318]">Tautan belum benar. Contoh: https://meet.google.com/abc-defg-hij</span>
        )}
      </label>
      {error && (
        <p role="alert" className="text-sm leading-5 font-medium text-[#b42318]">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2.5">
        <button type="submit" disabled={busy || !trimmed || invalid} className={cn(BUTTON.primary, DISABLED)}>
          {busy ? "Menyimpan…" : "Simpan link"}
        </button>
        <button type="button" disabled={busy} onClick={onDone} className={BUTTON.ghost}>
          Batal
        </button>
      </div>
    </form>
  );
}

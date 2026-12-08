/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CircleAlert } from "lucide-react";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { StateCard } from "@/components/lomba/StateCard";
import { BUTTON, FooterArt } from "@/components/membership/parts";
import { BUTTON_SM, MentorAvatar } from "@/components/mentor/parts";
import { showToast, Toaster } from "@/components/profile/Toast";
import { formatRupiah } from "@/data/membership";
import {
  getMentor,
  getMentoring,
  getMentors,
  getMyMentorings,
  isOpenMentoring,
  MENTORING_STATUS_LABEL,
  setMentoringNote,
  TIER_LABEL,
  TOPIC_LABEL,
  type MentorDetail,
  type Mentoring,
} from "@/lib/mentors";
import { CARD_BOX, H4 } from "./parts";
import { SessionCard } from "./SessionCard";
import { deadlineLabel } from "./time";

interface Loaded {
  mentoring: Mentoring;
  mentor: MentorDetail | null;
  /** Semua pembelian akun ini, terbaru dulu. */
  all: Mentoring[];
}

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "empty" }
  | ({ status: "ready" } & Loaded);

/**
 * Detail pembelian tidak mengirim id mentor (hanya nama), padahal topik, slot kosong, dan profil
 * dibaca dari GET /mentors/:id. Selama backend belum menambah `mentorId`, mentor dicari dari
 * direktori dengan nama yang sama persis; bila tidak tepat satu, data mentor dianggap tidak ada.
 */
async function resolveMentor(mentoring: Mentoring): Promise<MentorDetail | null> {
  let id = mentoring.mentorId;
  if (!id) {
    const matches = (await getMentors()).filter((m) => m.name === mentoring.mentorName);
    if (matches.length !== 1) return null;
    id = matches[0].id;
  }
  return getMentor(id);
}

async function load(selectedId: string | null): Promise<Loaded | null> {
  const all = await getMyMentorings();
  if (all.length === 0) return null;
  const pick =
    all.find((m) => m.id === selectedId) ??
    all.find(isOpenMentoring) ??
    all.find((m) => m.status !== "DIBATALKAN") ??
    all[0];
  // Detail membawa catatan pembeli; daftar tidak.
  const mentoring = (await getMentoring(pick.id)) ?? pick;
  const mentor = await resolveMentor(mentoring).catch(() => null);
  return { mentoring, mentor, all };
}

export function JadwalSesiView() {
  const selectedId = useSearchParams().get("id");
  const [state, setState] = useState<State>({ status: "loading" });

  const reload = useCallback(
    () =>
      load(selectedId).then(
        (data) => setState(data ? { status: "ready", ...data } : { status: "empty" }),
        (error: Error) =>
          setState((current) =>
            current.status === "ready" ? current : { status: "error", message: error.message },
          ),
      ),
    [selectedId],
  );

  useEffect(() => {
    void reload();
  }, [reload]);

  return (
    <div className="relative isolate">
      <PageBackdrop />
      <Toaster />
      <div className="mx-auto flex max-w-[1160px] flex-col gap-5">
        {state.status === "loading" && <Skeleton />}
        {state.status === "error" && (
          <>
            <Heading description="Ajukan dua sesi secara berurutan. Topik ditentukan mentor. Semua waktu dalam WIB." />
            <StateCard icon={CircleAlert} title="Jadwal sesi belum bisa dimuat" description={state.message}>
              <button
                type="button"
                className={BUTTON.primary}
                onClick={() => {
                  setState({ status: "loading" });
                  void reload();
                }}
              >
                Coba lagi
              </button>
            </StateCard>
          </>
        )}
        {state.status === "empty" && (
          <>
            <Heading />
            <Empty />
          </>
        )}
        {state.status === "ready" && <Content {...state} reload={reload} />}
        <FooterArt />
      </div>
    </div>
  );
}

function Heading({ description }: { description?: string }) {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-3xl font-bold tracking-tight text-[#1c1316] md:text-[40px] md:leading-12">Jadwal Sesi</h1>
      {description && <p className="text-sm leading-5 text-[#5c4b50]">{description}</p>}
    </header>
  );
}

function Content({ mentoring, mentor, all, reload }: Loaded & { reload: () => Promise<void> }) {
  const sessions = mentoring.sessions;
  const ide = sessions.find((s) => s.stage === "IDE");
  const review = sessions.find((s) => s.stage === "REVIEW");
  const firstName = mentoring.mentorName.split(/\s+/)[0] ?? mentoring.mentorName;
  const slots = mentor?.freeSlots ?? [];
  const done = sessions.filter((s) => s.state === "SELESAI" || s.state === "HANGUS").length;
  const others = all.filter((m) => m.id !== mentoring.id);

  const description =
    mentoring.status === "COMPLETED"
      ? "Kedua sesi selesai. Kamu dapat membaca catatan atau membeli Sesi Mentoring baru."
      : "Ajukan dua sesi secara berurutan. Topik ditentukan mentor. Semua waktu dalam WIB.";

  return (
    <>
      <Heading description={description} />

      <section
        aria-label="Pembelian Sesi Mentoring"
        className="relative flex flex-wrap items-center justify-between gap-2 overflow-hidden rounded-2xl bg-[linear-gradient(177deg,#fac9a8_0%,#f7b3c4_71.4%)] px-[18px] py-3.5"
      >
        <img
          alt=""
          aria-hidden="true"
          src="/img/jadwal/latar-konteks.svg"
          width={373.333}
          height={112}
          className="pointer-events-none absolute -top-[21px] right-0 max-sm:hidden"
        />
        <div className="relative flex flex-col gap-0.5 text-sm leading-5 text-[#1c1316]">
          <p className="font-semibold">Sesi Mentoring · {TIER_LABEL[mentoring.tier]}</p>
          <p>{mentoring.mentorName}</p>
        </div>
        <p className="relative text-xs leading-4 font-medium text-[#1c1316]/80">
          {MENTORING_STATUS_LABEL[mentoring.status]} · {formatRupiah(mentoring.price)}
          {mentoring.status === "ACTIVE" && mentoring.messageDeadline
            ? ` · pesan slot sebelum ${deadlineLabel(mentoring.messageDeadline)}`
            : ""}
        </p>
      </section>

      {mentoring.status === "PENDING_PAYMENT" && (
        <section className={`${CARD_BOX} flex flex-col items-start gap-2 p-5`}>
          <h2 className="text-2xl leading-8 font-bold text-[#1c1316]">Menunggu pembayaran</h2>
          <p className="text-sm leading-5 text-[#5c4b50]">
            Selesaikan pembayaran dalam 24 jam. Jadwal bisa dipilih setelah pembayaran berhasil.
          </p>
          <Link href={`/cari-mentor/pembayaran/${encodeURIComponent(mentoring.id)}`} className={BUTTON_SM}>
            Lihat status pembayaran
          </Link>
        </section>
      )}

      {mentoring.status === "DIBATALKAN" && (
        <section className={`${CARD_BOX} flex flex-col items-start gap-2 p-5`}>
          <h2 className="text-2xl leading-8 font-bold text-[#1c1316]">Pesanan dibatalkan</h2>
          <p className="text-sm leading-5 text-[#5c4b50]">
            Pembayaran gagal atau tidak diselesaikan dalam 24 jam. Kamu bisa memesan Sesi Mentoring lagi.
          </p>
          <Link href="/cari-mentor" className={BUTTON_SM}>
            Cari mentor
          </Link>
        </section>
      )}

      {mentoring.status === "COMPLETED" && (
        <section className={`${CARD_BOX} flex flex-col items-start gap-2 p-5`}>
          <h2 className="text-2xl leading-8 font-bold text-[#1c1316]">Kedua sesi selesai</h2>
          <p className="text-sm leading-5 text-[#5c4b50]">
            Pembelian berikutnya sudah tersedia. Riwayat dan catatan tetap bisa dibaca.
          </p>
          <Link
            href="/cari-mentor"
            className="inline-flex min-h-10 items-center rounded-full bg-[#9b1b3d] px-4 text-sm font-semibold text-white outline-none hover:bg-[#7a1530] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40"
          >
            Cari mentor lagi
          </Link>
        </section>
      )}

      {mentor && mentor.topics.some((t) => t.key) && (
        <section aria-labelledby="topik-sesi" className={`${CARD_BOX} flex flex-col gap-2 p-4`}>
          <h2 id="topik-sesi" className={H4}>
            Topik sesi mentor
          </h2>
          {mentor.topics.map((topic, index) => (
            <div key={index} className="flex flex-col gap-0.5">
              <p className="text-sm leading-5 text-[#5c4b50]">Sesi {index + 1}</p>
              <p className="text-base leading-6 font-semibold text-[#1c1316]">
                {topic.key ? TOPIC_LABEL[topic.key] : "Belum ditentukan mentor"}
              </p>
              {topic.note && <p className="text-sm leading-5 text-[#5c4b50]">{topic.note}</p>}
            </div>
          ))}
        </section>
      )}

      <NoteCard mentoring={mentoring} locked={done >= 2} onSaved={reload} />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <SessionCard
            key={`IDE-${ide?.id ?? "baru"}-${ide?.state ?? ""}`}
            stage="IDE"
            session={ide}
            mentoring={mentoring}
            slots={slots}
            mentorFirstName={firstName}
            hasIdeSession={Boolean(ide)}
            onChanged={reload}
          />
          <SessionCard
            key={`REVIEW-${review?.id ?? "baru"}-${review?.state ?? ""}`}
            stage="REVIEW"
            session={review}
            mentoring={mentoring}
            slots={slots}
            mentorFirstName={firstName}
            hasIdeSession={Boolean(ide)}
            onChanged={reload}
          />
        </div>

        <aside className="flex flex-col gap-4">
          <section aria-label="Mentor" className={`${CARD_BOX} flex flex-col gap-3 p-5`}>
            <div className="flex items-center gap-3">
              <MentorAvatar name={mentoring.mentorName} avatarUrl={mentor?.avatarUrl ?? null} size="sm" />
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="truncate text-sm leading-5 font-semibold text-[#1c1316]">{mentoring.mentorName}</p>
                <p className="text-xs leading-4 font-medium text-[#5c4b50]">
                  {TIER_LABEL[mentoring.tier]}
                  {mentor?.reason ? ` · ${mentor.reason}` : ""}
                </p>
              </div>
            </div>
            {mentor && (
              <Link href={`/cari-mentor/${encodeURIComponent(mentor.id)}`} className={`${BUTTON.secondary} w-full`}>
                Lihat profil mentor
              </Link>
            )}
          </section>

          <section aria-labelledby="aturan-sesi" className={`${CARD_BOX} flex flex-col gap-3 p-5`}>
            <h2 id="aturan-sesi" className={H4}>
              Aturan sesi
            </h2>
            <ul className="flex flex-col gap-3 text-sm leading-5 text-[#5c4b50]">
              <li>• Slot yang kamu minta ditahan sampai mentor merespons (maks. 24 jam).</li>
              <li>• Satu slot hanya untuk satu tim; jadwal yang bentrok tidak bisa dipilih.</li>
              <li>• Jadwal terkonfirmasi tetap. Jika mentor membatalkan, jatah sesi kembali ke tim.</li>
              <li>• Laporkan ketidakhadiran mentor lewat Customer Service.</li>
              <li>• Slot dapat dipesan selama 30 hari sejak pembelian aktif.</li>
            </ul>
          </section>

          {others.length > 0 && (
            <section aria-labelledby="pembelian-lain" className={`${CARD_BOX} flex flex-col gap-3 p-5`}>
              <h2 id="pembelian-lain" className={H4}>
                Pembelian lain
              </h2>
              <ul className="flex flex-col gap-2 text-sm leading-5">
                {others.map((m) => (
                  <li key={m.id}>
                    <Link
                      href={`/mentoring?id=${encodeURIComponent(m.id)}`}
                      className="flex justify-between gap-2 rounded-xl border border-[#eadfe2] px-3 py-2 outline-none hover:border-[#f5b8c6] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40"
                    >
                      <span className="font-semibold text-[#1c1316]">{m.mentorName}</span>
                      <span className="text-[#5c4b50]">{MENTORING_STATUS_LABEL[m.status]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

/** Catatan untuk mentor. Masih bisa diubah sampai kedua sesi selesai. */
function NoteCard({
  mentoring,
  locked,
  onSaved,
}: {
  mentoring: Mentoring;
  locked: boolean;
  onSaved: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(mentoring.buyerNote ?? "");
  const [saving, setSaving] = useState(false);
  const note = mentoring.buyerNote?.trim();

  async function save() {
    setSaving(true);
    try {
      await setMentoringNote(mentoring.id, draft.trim());
      showToast("Catatan tersimpan. Mentor mendapat notifikasi.");
      setEditing(false);
      await onSaved();
    } catch (error) {
      showToast((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="catatan-mentor" className="flex flex-col items-start gap-2 rounded-2xl bg-[#fdf4ec] p-4">
      <h2 id="catatan-mentor" className={H4}>
        Catatan untuk mentor
      </h2>
      {editing ? (
        <>
          <label htmlFor="catatan-input" className="sr-only">
            Catatan untuk mentor
          </label>
          <textarea
            id="catatan-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={2000}
            rows={4}
            placeholder="Ceritakan lomba, progres tim, dan apa yang ingin dibahas."
            className="w-full resize-y rounded-xl border border-[#eadfe2] bg-white px-3 py-2 text-sm leading-5 text-[#1c1316] outline-none placeholder:text-[#7d6a70] focus-visible:border-[#9b1b3d] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/20"
          />
          <p className="text-xs leading-4 font-medium text-[#5c4b50]">{draft.length}/2000</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={save}
              className="inline-flex min-h-10 items-center rounded-full bg-[#9b1b3d] px-4 text-sm font-semibold text-white outline-none hover:bg-[#7a1530] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40 disabled:opacity-60"
            >
              {saving ? "Menyimpan…" : "Simpan catatan"}
            </button>
            <button
              type="button"
              disabled={saving}
              className={BUTTON_SM}
              onClick={() => {
                setDraft(mentoring.buyerNote ?? "");
                setEditing(false);
              }}
            >
              Batal
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm leading-5 whitespace-pre-line text-[#5c4b50]">{note || "Belum ada catatan."}</p>
          <p className="text-xs leading-4 font-medium text-[#5c4b50]">
            {mentoring.buyerNoteUpdatedAt
              ? `Diperbarui ${deadlineLabel(mentoring.buyerNoteUpdatedAt)}`
              : "Belum ada pembaruan"}
          </p>
          {locked ? (
            <p className="text-xs leading-4 font-medium text-[#7d6a70]">Catatan dikunci karena kedua sesi selesai.</p>
          ) : (
            (mentoring.status === "ACTIVE" || mentoring.status === "PENDING_PAYMENT") && (
              <button type="button" className={BUTTON_SM} onClick={() => setEditing(true)}>
                Ubah catatan
              </button>
            )
          )}
        </>
      )}
    </section>
  );
}

function Empty() {
  return (
    <section className="flex flex-col items-center gap-3 rounded-2xl border border-[#eadfe2] px-6 py-12 text-center sm:px-10">
      <img alt="" src="/img/jadwal/eve-menjadwalkan.svg" width={110} height={110} className="size-[110px]" />
      <h2 className="text-2xl leading-8 font-bold tracking-[-0.12px] text-[#1c1316]">Belum ada sesi mentoring</h2>
      <p className="max-w-2xl text-sm leading-5 text-[#5c4b50]">
        Mentoring opsional. Kamu tetap bisa ikut lomba tanpa mentor. Kalau ingin dibimbing, pilih mentor untuk lomba
        yang sedang kamu ikuti.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/cari-mentor" className={BUTTON.primary}>
          Cari mentor
        </Link>
        <Link href="/lomba-saya" className={BUTTON.secondary}>
          Lihat Lomba Saya
        </Link>
      </div>
    </section>
  );
}

function Skeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat jadwal sesi" className="flex flex-col gap-5">
      <div className="h-14 w-60 animate-pulse rounded-xl bg-white/70" />
      <div className="h-16 animate-pulse rounded-2xl bg-white/70" />
      <div className="h-32 animate-pulse rounded-2xl bg-white/70" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="h-80 animate-pulse rounded-2xl bg-white/70" />
        <div className="h-60 animate-pulse rounded-2xl bg-white/70" />
      </div>
    </div>
  );
}

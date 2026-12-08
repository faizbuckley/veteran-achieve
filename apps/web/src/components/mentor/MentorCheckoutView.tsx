"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { FooterArt } from "@/components/membership/parts";
import { showToast, Toaster } from "@/components/profile/Toast";
import { formatRupiah } from "@/data/membership";
import { getMyMembership } from "@/lib/membership";
import { useAsyncData } from "@/hooks/useAsyncData";
import { ApiError, getMyLobbies, type MyLobby } from "@/lib/lobbies";
import {
  getMentor,
  getMyMentorings,
  isOpenMentoring,
  MENTORING_STATUS_LABEL,
  purchaseMentoring,
  setMentoringNote,
  TIER_LABEL,
  type MentorDetail,
  type Mentoring,
} from "@/lib/mentors";
import { cn } from "@/lib/utils";
import {
  BUTTON,
  BUTTON_SM,
  Breadcrumb,
  CARD,
  EmptyNote,
  InfoRow,
  MentorAvatar,
  SHADOW_FLOAT,
  TierBadge,
} from "./parts";

const SHELL = "mx-auto flex max-w-[1160px] flex-col gap-5";
const NOTE_MAX = 2000;

async function loadCheckout(id: string) {
  const [mentor, mentorings] = await Promise.all([getMentor(id), getMyMentorings()]);
  return { mentor, open: mentorings.find(isOpenMentoring) ?? null };
}

export function MentorCheckoutView({ id }: { id: string }) {
  const teamId = useSearchParams().get("tim");
  const loader = useCallback(() => loadCheckout(id), [id]);
  const { state, retry } = useAsyncData(loader);

  return (
    <div className="relative isolate">
      <PageBackdrop />
      <Toaster />
      <div className={SHELL}>
        {state.status === "loading" ? (
          <div role="status" className="flex animate-pulse flex-col gap-5 motion-reduce:animate-none">
            <span className="sr-only">Memuat checkout…</span>
            <div className="h-5 w-64 rounded bg-muted" />
            <div className="h-12 w-2/3 rounded-lg bg-muted" />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
              <div className="h-80 rounded-2xl bg-muted" />
              <div className="h-80 rounded-2xl bg-muted" />
            </div>
          </div>
        ) : state.status === "error" ? (
          <>
            <Heading mentor={null} />
            <section role="alert" className={`${CARD} flex flex-col items-center gap-3 px-6 py-10 text-center`}>
              <h2 className="text-xl leading-7 font-medium text-[#1c1316]">Checkout belum bisa dimuat</h2>
              <p className="text-sm leading-5 font-normal text-[#5c4b50]">Periksa koneksi, lalu coba lagi.</p>
              <button type="button" onClick={retry} className={BUTTON.primary}>
                Coba lagi
              </button>
            </section>
          </>
        ) : !state.data.mentor ? (
          <>
            <Heading mentor={null} />
            <section className={`${CARD} flex flex-col items-center gap-3 px-6 py-10 text-center`}>
              <h2 className="text-xl leading-7 font-medium text-[#1c1316]">Mentor tidak ditemukan</h2>
              <p className="text-sm leading-5 font-normal text-[#5c4b50]">
                Mentor ini tidak ada atau belum tampil di direktori.
              </p>
              <Link href="/cari-mentor" className={BUTTON.secondary}>
                Kembali ke Cari Mentor
              </Link>
            </section>
          </>
        ) : state.data.open ? (
          <>
            <Heading mentor={state.data.mentor} description="Satu pembelian menunggu pembayaran atau aktif per akun." />
            <AlreadyOwned mentoring={state.data.open} />
          </>
        ) : (
          <>
            <Heading
              mentor={state.data.mentor}
              description="Satu pembelian untuk dua sesi dengan mentor yang sama. Kamu bisa memesan slot selama 30 hari sejak pembelian aktif."
            />
            <CheckoutForm mentor={state.data.mentor} initialTeamId={teamId} onConflict={retry} />
          </>
        )}
        <FooterArt />
      </div>
    </div>
  );
}

function Heading({ mentor, description }: { mentor: MentorDetail | null; description?: string }) {
  return (
    <>
      <Breadcrumb
        items={[
          { label: "Cari mentor", href: "/cari-mentor" },
          ...(mentor ? [{ label: mentor.name, href: `/cari-mentor/${encodeURIComponent(mentor.id)}` }] : []),
          { label: "Checkout" },
        ]}
      />
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-[#1c1316] md:text-[40px] md:leading-12">
          Checkout Sesi Mentoring
        </h1>
        {description && <p className="text-sm leading-5 font-normal text-[#5c4b50]">{description}</p>}
      </header>
    </>
  );
}

/** Ditampilkan kalau akun masih punya pembelian Sesi Mentoring yang berjalan. */
function AlreadyOwned({ mentoring }: { mentoring: Mentoring }) {
  return (
    <section className={`${CARD} relative flex flex-col gap-3 overflow-hidden p-6`}>
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[#ebc55c]" />
      <h2 className="text-xl leading-7 font-medium text-[#1c1316]">Kamu masih punya Sesi Mentoring aktif</h2>
      <div className="flex flex-col gap-2">
        <p className="text-base leading-6 font-semibold text-[#1c1316]">{mentoring.mentorName}</p>
        <p className="text-sm leading-5 font-normal text-[#5c4b50]">{MENTORING_STATUS_LABEL[mentoring.status]}</p>
      </div>
      <p className="text-sm leading-5 font-normal text-[#5c4b50]">
        Pembelian berikutnya tersedia setelah kedua sesi selesai atau hangus, atau pembelian dikembalikan.
      </p>
      <Link href={`/cari-mentor/pembayaran/${encodeURIComponent(mentoring.id)}`} className={`${BUTTON.secondary} self-start`}>
        Lihat pembelian saya
      </Link>
    </section>
  );
}

function CheckoutForm({
  mentor,
  initialTeamId,
  onConflict,
}: {
  mentor: MentorDetail;
  initialTeamId: string | null;
  onConflict: () => void;
}) {
  const router = useRouter();
  const [teams, setTeams] = useState<MyLobby[] | null>(null);
  const [teamsError, setTeamsError] = useState(false);
  const [teamId, setTeamId] = useState(initialTeamId ?? "");
  const [pickingTeam, setPickingTeam] = useState(Boolean(initialTeamId));
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Nominal kupon Champion yang akan dipakai server; null selama belum terbaca.
  const [coupon, setCoupon] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMyMembership().then(
      (m) => !cancelled && setCoupon(m.coupons[0]?.amount ?? 0),
      () => !cancelled && setCoupon(0),
    );
    return () => {
      cancelled = true;
    };
  }, []);
  // Server membatasi potongan supaya harga tidak pernah nol.
  const discount = coupon ? Math.max(0, Math.min(coupon, mentor.price - 1)) : 0;

  // Daftar tim dimuat saat pembeli memilih konteks lomba (atau datang dari ?tim=).
  useEffect(() => {
    if (!pickingTeam) return;
    let cancelled = false;
    getMyLobbies().then(
      (all) => !cancelled && setTeams(all.filter((lobby) => lobby.me.status === "ACCEPTED")),
      () => !cancelled && setTeamsError(true),
    );
    return () => {
      cancelled = true;
    };
  }, [pickingTeam]);
  const selectedTeam = teams?.find((t) => t.id === teamId) ?? null;

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const created = await purchaseMentoring({ mentorId: mentor.id, lobbyId: teamId || undefined });
      if (note.trim()) {
        await setMentoringNote(created.id, note.trim()).catch(() =>
          showToast("Pesanan dibuat, tetapi catatan belum tersimpan. Ubah lagi di Jadwal Sesi."),
        );
      }
      router.push(created.paymentUrl);
    } catch (err) {
      setSubmitting(false);
      if (err instanceof ApiError && err.status === 409 && err.message.includes("Sesi Mentoring aktif")) {
        onConflict();
        return;
      }
      setError(err instanceof Error ? err.message : "Pesanan belum bisa dibuat. Coba lagi.");
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-4">
        <section aria-labelledby="detail-pesanan" className={`${CARD} flex flex-col gap-3 p-6`}>
          <h2 id="detail-pesanan" className="text-xl leading-7 font-medium text-[#1c1316]">
            Detail pesanan
          </h2>
          <div className="flex items-center gap-3">
            <MentorAvatar name={mentor.name} avatarUrl={mentor.avatarUrl} size="sm" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm leading-5">
              <p className="font-semibold text-[#1c1316]">{mentor.name}</p>
              <p className="font-normal text-[#7d6a70]">Mentor terverifikasi</p>
            </div>
            <TierBadge tier={mentor.tier} />
          </div>
          <div aria-hidden="true" className="h-px bg-[#eadfe2]" />
          <dl className="flex flex-col gap-3">
            <InfoRow label="Pembeli" value="Akun saya" />
            <InfoRow
              label="Lomba dan cabang (opsional)"
              value={selectedTeam ? `${selectedTeam.kegiatan.title} · ${selectedTeam.teamName}` : "Tidak memilih lomba"}
            />
            <InfoRow label="Batas pesan slot" value="30 hari setelah pembelian aktif" />
          </dl>
          <div className="flex flex-col gap-1.5 rounded-2xl bg-[#fbf7f7] p-3.5">
            <p className="text-sm leading-5 font-semibold text-[#1c1316]">2 sesi</p>
            <p className="text-sm leading-5 font-normal text-[#5c4b50]">Sesi 1 dan Sesi 2 mengikuti topik mentor.</p>
            <p className="text-xs leading-4 font-medium text-[#7d6a70]">
              Booking tiap sesi dibuka setelah pembayaran terverifikasi.
            </p>
          </div>
        </section>

        <section aria-labelledby="kupon" className={`${CARD} flex flex-col gap-3 p-6`}>
          <h2 id="kupon" className="text-xl leading-7 font-medium text-[#1c1316]">
            Kupon
          </h2>
          {/* Kupon Champion ikut modul Membership yang belum dibangun di backend. */}
          <EmptyNote>Belum ada kupon yang bisa dipakai.</EmptyNote>
        </section>

        <section aria-labelledby="konteks" className={`${CARD} flex flex-col gap-2 p-4`}>
          <h2 id="konteks" className="font-sans text-base leading-6 font-semibold text-[#1c1316]">
            Konteks untuk mentor
          </h2>
          <p className="text-sm leading-5 font-normal text-[#5c4b50]">
            Pilih lomba dari tim yang kamu ikuti dan tulis kebutuhanmu jika relevan.
          </p>

          {!pickingTeam ? (
            <button type="button" onClick={() => setPickingTeam(true)} className={`${BUTTON_SM} self-start`}>
              Pilih konteks lomba
            </button>
          ) : teamsError ? (
            <p role="alert" className="text-sm leading-5 font-normal text-[#b3261e]">
              Daftar tim belum bisa dimuat. Kamu tetap bisa membeli tanpa konteks lomba.
            </p>
          ) : !teams ? (
            <p className="text-sm leading-5 font-normal text-[#7d6a70]">Memuat tim…</p>
          ) : teams.length === 0 ? (
            <EmptyNote>Belum ada tim yang kamu ikuti.</EmptyNote>
          ) : (
            <label className="flex flex-col gap-1.5">
              <span className="text-sm leading-5 font-semibold text-[#5c4b50]">Lomba dari tim</span>
              <select
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
                className="h-12 rounded-xl border border-[#eadfe2] bg-white px-4 text-base font-normal text-[#1c1316] outline-none focus-visible:border-[#f43f5e] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/20"
              >
                <option value="">Tidak memilih lomba</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.kegiatan.title} · {t.teamName}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="mt-1 flex flex-col gap-1.5">
            <span className="text-sm leading-5 font-semibold text-[#5c4b50]">Kebutuhan untuk mentor (opsional)</span>
            <textarea
              value={note}
              maxLength={NOTE_MAX}
              rows={4}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Belum ditambahkan"
              className="rounded-xl border border-[#eadfe2] bg-white px-4 py-3 text-sm leading-5 font-normal text-[#1c1316] outline-none placeholder:text-[#7d6a70] focus-visible:border-[#f43f5e] focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/20"
            />
            <span className="text-xs leading-4 font-medium text-[#7d6a70]">
              {note.length}/{NOTE_MAX} · bisa diubah sampai sesi 2 selesai.
            </span>
          </label>
          <button
            type="button"
            onClick={() => setNote("")}
            disabled={!note}
            className={`${BUTTON_SM} self-start`}
          >
            Kosongkan kebutuhan
          </button>
        </section>
      </div>

      <section
        aria-labelledby="ringkasan-bayar"
        className={cn("flex flex-col gap-3 rounded-2xl border border-[#f5b8c6] bg-white p-6 lg:sticky lg:top-6", SHADOW_FLOAT)}
      >
        <h2 id="ringkasan-bayar" className="text-xl leading-7 font-medium text-[#1c1316]">
          Ringkasan pembayaran
        </h2>
        <dl className="flex flex-col gap-3 rounded-2xl border border-[#eadfe2] p-4">
          <InfoRow label={`Sesi Mentoring · ${TIER_LABEL[mentor.tier]}`} value={formatRupiah(mentor.price)} />
          <InfoRow label="Saldo Vallet" value={<span className="font-normal text-[#7d6a70]">Belum tersedia</span>} />
          <InfoRow
            label="Kupon Champion"
            value={
              discount > 0 ? (
                `−${formatRupiah(discount)}`
              ) : (
                <span className="font-normal text-[#7d6a70]">{coupon === null ? "Memeriksa…" : "Tidak ada"}</span>
              )
            }
          />
          <div className="flex items-center gap-2 text-[#1c1316]">
            <dt className="flex-1 text-base leading-6 font-semibold">Sisa bayar</dt>
            <dd aria-live="polite" className="font-display text-xl leading-7 font-medium">
              {formatRupiah(mentor.price - discount)}
            </dd>
          </div>
        </dl>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm leading-5 font-normal text-[#b3261e]">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={submit}
          disabled={submitting}
          className={cn(BUTTON.primary, "w-full disabled:pointer-events-none disabled:opacity-60")}
        >
          {submitting ? "Membuat pesanan…" : "Lanjut ke pembayaran"}
        </button>
        <p className="text-xs leading-4 font-medium text-[#7d6a70]">
          Kamu diarahkan ke halaman pembayaran. Sesi Mentoring aktif setelah pembayaran berhasil, dan pesanan yang
          tidak dibayar dalam 24 jam dibatalkan otomatis.
        </p>
      </section>
    </div>
  );
}

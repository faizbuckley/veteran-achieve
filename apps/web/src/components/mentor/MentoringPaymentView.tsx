/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { FooterArt } from "@/components/membership/parts";
import { showToast, Toaster } from "@/components/profile/Toast";
import { formatRupiah } from "@/data/membership";
import { getTransactions } from "@/lib/membership";
import {
  formatDateTime,
  getMentoring,
  MENTORING_STATUS_LABEL,
  TIER_LABEL,
  type Mentoring,
  type MentoringStatus,
} from "@/lib/mentors";
import { BUTTON, CARD } from "./parts";

// Selama menunggu pembayaran, status dibaca ulang berkala supaya halaman ikut berubah setelah dibayar.
const POLL_MS = 30_000;

type State = { status: "loading" } | { status: "error" } | { status: "ready"; data: Mentoring | null };

const VIEW: Record<MentoringStatus, { mascot: string; title: string; description: string }> = {
  PENDING_PAYMENT: {
    mascot: "bekerja",
    title: "Menunggu pembayaran",
    description:
      "Pesananmu sudah tercatat. Selesaikan pembayaran dalam 24 jam; setelah itu pesanan dibatalkan otomatis.",
  },
  ACTIVE: {
    mascot: "juara",
    title: "Pembayaran berhasil",
    description: "Sesi Mentoring aktif. Buka Jadwal Sesi untuk menambahkan catatan dan memilih slot.",
  },
  COMPLETED: {
    mascot: "jempol",
    title: "Sesi Mentoring selesai",
    description: "Kedua sesi sudah selesai. Kamu bisa membeli Sesi Mentoring baru kapan saja.",
  },
  HANGUS: {
    mascot: "lelah",
    title: "Sesi Mentoring hangus",
    description: "Batas 30 hari untuk memesan slot sudah lewat. Buat pesanan baru untuk melanjutkan.",
  },
  DIBATALKAN: {
    mascot: "sedih",
    title: "Pesanan dibatalkan",
    description:
      "Pembayaran gagal atau tidak diselesaikan dalam 24 jam. Kupon yang sempat dipakai sudah dikembalikan, dan kamu bisa memesan lagi.",
  },
};

export function MentoringPaymentView({ id }: { id: string }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [checking, setChecking] = useState(false);
  const previous = useRef<MentoringStatus | null>(null);

  // State hanya diubah di callback promise, setelah respons server tiba.
  const load = useCallback(
    () =>
      getMentoring(id).then(
        (data) => {
          // Toast hanya saat status berubah dari menunggu ke aktif selagi halaman terbuka.
          if (previous.current === "PENDING_PAYMENT" && data?.status === "ACTIVE") {
            showToast("Sesi Mentoring aktif. Jadwalkan sesi pertamamu.");
          }
          previous.current = data?.status ?? null;
          setState({ status: "ready", data });
          return data;
        },
        () => {
          // Gagal saat polling: tetap tampilkan status terakhir.
          setState((current) => (current.status === "ready" ? current : { status: "error" }));
          return null;
        },
      ),
    [id],
  );

  useEffect(() => {
    load();
  }, [load]);

  const pending = state.status === "ready" && state.data?.status === "PENDING_PAYMENT";

  // Satu akun hanya bisa punya satu pesanan Sesi Mentoring yang belum dibayar, jadi transaksi
  // Sesi Mentoring yang masih menunggu adalah milik pesanan ini.
  const [pendingOrder, setPendingOrder] = useState<string | null>(null);
  useEffect(() => {
    if (!pending) return;
    let cancelled = false;
    getTransactions().then(
      (rows) => {
        const row = rows.find((r) => r.jenis === "SESI_MENTORING" && r.status === "PENDING");
        if (!cancelled) setPendingOrder(row?.orderId ?? null);
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [pending]);
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(timer);
  }, [pending, load]);

  async function checkNow() {
    setChecking(true);
    const data = await load();
    setChecking(false);
    if (data?.status === "PENDING_PAYMENT") showToast("Pembayaran masih menunggu konfirmasi.");
  }

  return (
    <div className="relative isolate">
      <PageBackdrop />
      <Toaster />
      <div className="mx-auto flex max-w-[1160px] flex-col gap-5">
        {state.status === "loading" ? (
          <div role="status" className={`${CARD} mx-auto h-96 w-full max-w-[640px] animate-pulse  motion-reduce:animate-none`}>
            <span className="sr-only">Memuat status pembayaran…</span>
          </div>
        ) : state.status === "error" ? (
          <StatusCard title="Status pembayaran belum bisa dimuat" description="Periksa koneksi, lalu coba lagi.">
            <button type="button" onClick={() => void load()} className={BUTTON.primary}>
              Coba lagi
            </button>
          </StatusCard>
        ) : !state.data ? (
          <StatusCard title="Pembelian tidak ditemukan" description="Pembelian ini tidak ada atau bukan milik akunmu.">
            <Link href="/cari-mentor" className={BUTTON.primary}>
              Kembali ke Cari Mentor
            </Link>
          </StatusCard>
        ) : (
          <StatusCard
            mascot={VIEW[state.data.status].mascot}
            title={VIEW[state.data.status].title}
            description={VIEW[state.data.status].description}
            details={<Details mentoring={state.data} />}
            footnote={
              state.data.status === "PENDING_PAYMENT"
                ? "Sudah bayar? Status berubah otomatis setelah dikonfirmasi."
                : undefined
            }
          >
            {state.data.status === "PENDING_PAYMENT" && (
              <>
                {pendingOrder && (
                  <Link
                    href={`/pembayaran/simulasi?order=${encodeURIComponent(pendingOrder)}`}
                    className={BUTTON.primary}
                  >
                    Lanjutkan pembayaran
                  </Link>
                )}
                <button
                  type="button"
                  onClick={checkNow}
                  disabled={checking}
                  className={`${pendingOrder ? BUTTON.secondary : BUTTON.primary} disabled:pointer-events-none disabled:opacity-60`}
                >
                  {checking ? "Mengecek…" : "Cek status"}
                </button>
              </>
            )}
            {state.data.status === "ACTIVE" && (
              <Link href="/mentoring" className={BUTTON.primary}>
                Buka Jadwal Sesi
              </Link>
            )}
            {(state.data.status === "COMPLETED" || state.data.status === "HANGUS" || state.data.status === "DIBATALKAN") && (
              <Link href="/cari-mentor" className={BUTTON.primary}>
                Cari mentor lagi
              </Link>
            )}
          </StatusCard>
        )}
        <FooterArt />
      </div>
    </div>
  );
}

function Details({ mentoring }: { mentoring: Mentoring }) {
  const rows: [string, string][] = [
    ["No. pesanan", mentoring.id],
    ["Paket", `Sesi Mentoring · ${TIER_LABEL[mentoring.tier]}`],
    ["Mentor", mentoring.mentorName],
    ["Nominal", formatRupiah(mentoring.price)],
    ["Status", MENTORING_STATUS_LABEL[mentoring.status]],
  ];
  if (mentoring.activatedAt) rows.push(["Aktif sejak", formatDateTime(mentoring.activatedAt)]);
  if (mentoring.messageDeadline) rows.push(["Batas pesan slot", formatDateTime(mentoring.messageDeadline)]);

  return (
    <dl className="flex w-full flex-col gap-2 rounded-2xl bg-[#fbf7f7] p-3.5 text-left text-sm leading-5">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="shrink-0 font-normal text-[#5c4b50]">{label}</dt>
          <dd className="min-w-0 truncate text-right font-semibold text-[#1c1316]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Kartu status pembayaran. */
function StatusCard({
  mascot,
  title,
  description,
  details,
  footnote,
  children,
}: {
  mascot?: string;
  title: string;
  description: string;
  details?: ReactNode;
  footnote?: string;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);

  // Isi kartu berganti tanpa pindah route, jadi fokus dipindah ke judul baru.
  useEffect(() => {
    heading.current?.focus();
  }, [title]);

  return (
    <section className={`${CARD} mx-auto flex w-full max-w-[640px] flex-col items-center gap-3.5 px-6 py-8 text-center shadow-[0_16px_32px_-6px_rgba(176,18,63,0.1)] `}>
      {mascot && (
        <span aria-hidden="true" className="flex size-24 items-center justify-center">
          <img alt="" src={`/img/membership/eve-${mascot}.svg`} className="max-h-[92%] max-w-[92%]" />
        </span>
      )}
      <h1 ref={heading} tabIndex={-1} className="text-2xl leading-8 font-bold text-[#1c1316] outline-none">
        {title}
      </h1>
      <p className="text-sm leading-5 font-normal text-[#5c4b50]">{description}</p>
      {details}
      <div className="flex flex-wrap justify-center gap-3">{children}</div>
      {footnote && <p className="text-xs leading-4 font-medium text-[#7d6a70]">{footnote}</p>}
    </section>
  );
}

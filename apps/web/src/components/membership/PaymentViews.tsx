"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CircleAlert } from "lucide-react";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { StateCard } from "@/components/lomba/StateCard";
import { PaymentStatusCard } from "@/components/membership/PaymentStatusCard";
import { BUTTON, FooterArt } from "@/components/membership/parts";
import { formatRupiah, planByCode } from "@/data/membership";
import { reloadBookmarks } from "@/hooks/useBookmarks";
import { getTransaction, simulatePayment, type TransactionDetail } from "@/lib/membership";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate">
      <PageBackdrop />
      <div className="mx-auto flex max-w-[1160px] flex-col gap-5 pt-4">
        {children}
        <FooterArt />
      </div>
    </div>
  );
}

const isMentoring = (order: TransactionDetail) => order.jenis === "SESI_MENTORING";

/** Halaman asal pembelian, dipakai untuk tombol kembali dan beli lagi. */
const homeOf = (order: TransactionDetail | null) =>
  order && isMentoring(order)
    ? { href: "/mentoring", label: "Buka Jadwal Sesi", retryHref: "/cari-mentor", retryLabel: "Cari mentor lagi" }
    : { href: "/membership", label: "Kembali ke paket", retryHref: "/membership", retryLabel: "Pilih paket lagi" };

/** Nama paket ditampilkan dengan nama yang dipakai di halaman membership (Contender, bukan Captain). */
async function fetchOrder(orderId: string): Promise<TransactionDetail> {
  const detail = await getTransaction(orderId);
  return { ...detail, planName: planByCode(detail.plan?.code)?.name ?? detail.planName };
}

function useOrder() {
  const orderId = useSearchParams().get("order");
  const [order, setOrder] = useState<TransactionDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    if (!orderId) return Promise.resolve();
    return fetchOrder(orderId).then(
      (next) => {
        setOrder(next);
        setError(null);
      },
      (e: Error) => setError(e.message),
    );
  }, [orderId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { orderId, order, error: orderId ? error : "Nomor pesanan tidak ditemukan.", refresh };
}

function OrderProblem({ message }: { message: string }) {
  return (
    <StateCard icon={CircleAlert} title="Pesanan tidak bisa dimuat" description={message}>
      <Link href="/membership" className={BUTTON.primary}>
        Kembali ke paket
      </Link>
    </StateCard>
  );
}

const Loading = () => (
  <div aria-busy="true" aria-label="Memuat pesanan" className="mx-auto h-80 w-full max-w-[620px] animate-pulse rounded-2xl bg-white/70" />
);

function summary(order: TransactionDetail) {
  const base = `${order.planName} · ${formatRupiah(order.amount)}`;
  return order.discount > 0 ? `${base} (kupon −${formatRupiah(order.discount)})` : base;
}

// Gateway palsu untuk demo. Hasil yang dipilih tetap dikirim ke webhook server, jadi alurnya sama
// dengan pembayaran sungguhan.
export function PaymentSimulationView() {
  const router = useRouter();
  const { orderId, order, error } = useOrder();
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function simulate(outcome: "success" | "failure") {
    if (!orderId) return;
    setSubmitting(true);
    setActionError(null);
    try {
      await simulatePayment(orderId, outcome);
      router.push(`/pembayaran/status?order=${encodeURIComponent(orderId)}`);
    } catch (e) {
      setActionError((e as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <Shell>
      {error ? (
        <OrderProblem message={error} />
      ) : !order ? (
        <Loading />
      ) : order.status !== "PENDING" ? (
        <PaymentStatusCard
          mascot="bekerja"
          title="Pesanan sudah diproses"
          amount={summary(order)}
          description="Pesanan ini sudah tidak menunggu pembayaran."
        >
          <Link href={`/pembayaran/status?order=${encodeURIComponent(order.orderId)}`} className={BUTTON.primary}>
            Lihat status pembayaran
          </Link>
        </PaymentStatusCard>
      ) : (
        <PaymentStatusCard
          mascot="bekerja"
          title="Simulasi pembayaran"
          amount={summary(order)}
          description="Ini simulasi gateway untuk demo, tidak ada uang yang dipindahkan. Pilih hasilnya; server memprosesnya seperti notifikasi dari payment gateway sungguhan."
        >
          {actionError && (
            <p role="alert" className="w-full rounded-xl bg-[#fdf0f3] px-4 py-3 text-sm text-[#7a1530]">
              {actionError}
            </p>
          )}
          <button
            type="button"
            className={`${BUTTON.primary} disabled:pointer-events-none disabled:opacity-60`}
            disabled={submitting}
            onClick={() => simulate("success")}
          >
            Bayar berhasil
          </button>
          <button
            type="button"
            className={`${BUTTON.secondary} disabled:pointer-events-none disabled:opacity-60`}
            disabled={submitting}
            onClick={() => simulate("failure")}
          >
            Bayar gagal
          </button>
          <Link href={homeOf(order).href} className={BUTTON.ghost}>
            Nanti saja
          </Link>
        </PaymentStatusCard>
      )}
    </Shell>
  );
}

// Statusnya selalu dibaca dari server, bukan dari parameter di URL.
export function PaymentStatusView() {
  const { orderId, order, error, refresh } = useOrder();
  const [checking, setChecking] = useState(false);

  // Begitu paket aktif, kuota bookmark di halaman lain ikut berubah.
  useEffect(() => {
    if (order?.status === "PAID" && !isMentoring(order)) reloadBookmarks();
  }, [order]);

  async function check() {
    setChecking(true);
    await refresh();
    setChecking(false);
  }

  if (error) return <Shell><OrderProblem message={error} /></Shell>;
  if (!order || !orderId) return <Shell><Loading /></Shell>;

  const home = homeOf(order);
  const mentoring = isMentoring(order);
  const again = (
    <Link href={home.retryHref} className={BUTTON.primary}>
      {home.retryLabel}
    </Link>
  );

  return (
    <Shell>
      {order.status === "PAID" && (
        <PaymentStatusCard
          mascot="juara"
          title="Pembayaran berhasil"
          amount={summary(order)}
          description={
            mentoring
              ? "Sesi Mentoring aktif. Buka Jadwal Sesi untuk menulis catatan dan memilih slot sesi pertama."
              : "Paket kamu sudah aktif. Kalau membeli Champion, kupon Sesi Mentoring sudah masuk ke akunmu."
          }
        >
          <Link href={home.href} className={BUTTON.primary}>
            {home.label}
          </Link>
          <Link href="/beranda" className={BUTTON.secondary}>
            Ke beranda
          </Link>
        </PaymentStatusCard>
      )}
      {order.status === "PENDING" && (
        <PaymentStatusCard
          mascot="bekerja"
          title="Menunggu pembayaran"
          amount={summary(order)}
          description={`Pembayaranmu belum tercatat. Bayar sebelum batas 24 jam; ${
            mentoring ? "Sesi Mentoring" : "paket"
          } aktif setelah konfirmasi dari penyedia pembayaran.`}
        >
          <Link href={`/pembayaran/simulasi?order=${encodeURIComponent(orderId)}`} className={BUTTON.primary}>
            Lanjutkan pembayaran
          </Link>
          <button
            type="button"
            className={`${BUTTON.secondary} disabled:pointer-events-none disabled:opacity-60`}
            disabled={checking}
            onClick={check}
          >
            {checking ? "Mengecek…" : "Cek status"}
          </button>
        </PaymentStatusCard>
      )}
      {order.status === "FAILED" && (
        <PaymentStatusCard
          mascot="sedih"
          title="Pembayaran gagal"
          amount={summary(order)}
          description={
            mentoring
              ? "Pembayaran ditolak penyedia, jadi pesanan ini dibatalkan dan kupon (kalau ada) dikembalikan. Kamu bisa memesan lagi."
              : "Pembayaran ditolak penyedia. Buat pesanan baru untuk mencoba lagi."
          }
        >
          {again}
        </PaymentStatusCard>
      )}
      {order.status === "EXPIRED" && (
        <PaymentStatusCard
          mascot="lelah"
          title="Pembayaran kedaluwarsa"
          amount={summary(order)}
          description="Batas bayar 24 jam sudah lewat. Buat pesanan baru untuk melanjutkan."
        >
          {again}
        </PaymentStatusCard>
      )}
    </Shell>
  );
}

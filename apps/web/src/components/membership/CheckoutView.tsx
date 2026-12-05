"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { PackageSearch } from "lucide-react";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { StateCard } from "@/components/lomba/StateCard";
import { PaymentStatusCard } from "@/components/membership/PaymentStatusCard";
import { BUTTON, CARD, FooterArt, PageHeading } from "@/components/membership/parts";
import { showToast, Toaster } from "@/components/profile/Toast";
import { Dialog } from "@/components/tim/parts";
import {
  findPaidPlan,
  formatRupiah,
  PAYMENT_METHODS,
  VALLET,
  type PaidPlan,
  type PaymentMethod,
} from "@/data/membership";
import { cn } from "@/lib/utils";

type Status = "review" | "pending" | "success" | "failed" | "expired";

export function CheckoutView() {
  const plan = findPaidPlan(useSearchParams().get("paket"));

  return (
    <div className="relative isolate">
      <PageBackdrop />
      <Toaster />
      <div className="mx-auto flex max-w-[1160px] flex-col gap-5">
        {plan ? (
          <CheckoutFlow key={plan.id} plan={plan} />
        ) : (
          <>
            <PageHeading title="Checkout paket" description="Periksa pesananmu sebelum membayar." />
            <StateCard
              icon={PackageSearch}
              title="Belum ada paket yang dipilih"
              description="Pilih Contender atau Champion dulu, lalu lanjutkan ke pembayaran."
            >
              <Link href="/membership" className={BUTTON.primary}>
                Lihat pilihan paket
              </Link>
            </StateCard>
          </>
        )}
        <FooterArt />
      </div>
    </div>
  );
}

function CheckoutFlow({ plan }: { plan: PaidPlan }) {
  const [status, setStatus] = useState<Status>("review");
  const [method, setMethod] = useState<PaymentMethod>(PAYMENT_METHODS[0]);
  const [useVallet, setUseVallet] = useState(false);
  const [simulating, setSimulating] = useState(false);

  // cacheComponents menyimpan state halaman yang ditinggalkan; checkout harus mulai dari awal lagi.
  useLayoutEffect(
    () => () => {
      setStatus("review");
      setSimulating(false);
    },
    [],
  );

  const valletUsed = useVallet ? Math.min(VALLET.balance, VALLET.maxPerOrder, plan.price) : 0;
  // Vallet hanya memotong harga paket; biaya admin tetap dibayar lewat metode pilihan.
  const total = plan.price - valletUsed + method.fee;
  const order = `${plan.name} · ${formatRupiah(total)} · ${method.name}`;

  function finish(result: Status) {
    showToast(null); // Toast "masih menunggu" jangan terbawa ke status berikutnya.
    setSimulating(false);
    setStatus(result);
    window.scrollTo({ top: 0 });
  }

  if (status === "pending") {
    return (
      <>
        <PaymentStatusCard
          mascot="bekerja"
          title="Menunggu pembayaran"
          amount={order}
          description={`${method.instruction} Bayar sebelum batas 24 jam. Paket aktif setelah konfirmasi dari penyedia pembayaran.`}
        >
          <button type="button" className={BUTTON.primary} onClick={() => setSimulating(true)}>
            Lanjutkan pembayaran
          </button>
          <button
            type="button"
            className={BUTTON.secondary}
            onClick={() => showToast("Pembayaran masih menunggu.")}
          >
            Cek status
          </button>
        </PaymentStatusCard>

        {simulating && (
          <Dialog title="Simulasi gateway Membership" onClose={() => setSimulating(false)}>
            <p className="text-base leading-6 font-normal">
              Pilih hasil untuk menguji pembaruan status pembayaran di prototipe.
            </p>
            <p className="text-base leading-6 font-semibold">{order}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={BUTTON.primary} onClick={() => finish("success")}>
                Berhasil
              </button>
              <button type="button" className={BUTTON.secondary} onClick={() => finish("failed")}>
                Gagal
              </button>
              <button type="button" className={BUTTON.secondary} onClick={() => finish("expired")}>
                Kedaluwarsa
              </button>
              <button type="button" className={BUTTON.secondary} onClick={() => setSimulating(false)}>
                Tutup
              </button>
            </div>
          </Dialog>
        )}
      </>
    );
  }

  if (status === "success") {
    return (
      <PaymentStatusCard
        mascot="juara"
        title="Pembayaran berhasil"
        amount={order}
        description={`Paket ${plan.name} aktif. Ini simulasi: belum ada tagihan dan paketmu di server tidak berubah.`}
      >
        <Link href="/membership" className={BUTTON.primary}>
          Kembali ke paket
        </Link>
      </PaymentStatusCard>
    );
  }

  if (status === "failed") {
    return (
      <PaymentStatusCard
        mascot="sedih"
        title="Pembayaran gagal"
        description="Pembayaran ditolak penyedia. Coba lagi atau pakai metode lain."
      >
        <button type="button" className={BUTTON.primary} onClick={() => finish("review")}>
          Coba bayar lagi
        </button>
        <button
          type="button"
          className={BUTTON.secondary}
          onClick={() => showToast("Riwayat transaksi belum tersedia.")}
        >
          Lihat riwayat transaksi
        </button>
      </PaymentStatusCard>
    );
  }

  if (status === "expired") {
    return (
      <PaymentStatusCard
        mascot="lelah"
        title="Pembayaran kedaluwarsa"
        description="Batas bayar 24 jam sudah lewat. Buat pesanan baru untuk melanjutkan."
      >
        <Link href="/membership" className={BUTTON.primary}>
          Pilih paket lagi
        </Link>
      </PaymentStatusCard>
    );
  }

  return (
    <>
      <PageHeading title="Checkout paket" description="Periksa pesananmu sebelum membayar." />

      <section aria-label="Saldo Vallet" className={`${CARD} flex flex-col items-start gap-2 p-4`}>
        <Row label="Saldo Vallet tersedia" value={formatRupiah(VALLET.balance)} muted />
        <button
          type="button"
          aria-pressed={useVallet}
          onClick={() => setUseVallet((value) => !value)}
          className={cn(
            "min-h-10 rounded-full border-[1.5px] border-[#9b1b3d] px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40",
            useVallet ? "bg-[#9b1b3d] text-white" : "bg-white text-[#9b1b3d] hover:bg-[#fdf0f3]",
          )}
        >
          Pakai / lepas Vallet (hingga {formatRupiah(VALLET.maxPerOrder)})
        </button>
        <Row label="Saldo terpakai" value={formatRupiah(valletUsed)} />
        <div className="flex w-full items-center justify-between gap-2 text-[#1c1316] sm:grid sm:grid-cols-2">
          <span className="text-base leading-6 font-semibold">Sisa bayar</span>
          <span className="font-display text-xl leading-7 font-medium">
            {formatRupiah(total)}
          </span>
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-5">
          <section aria-labelledby="ringkasan-pesanan" className={`${CARD} flex flex-col gap-3.5 p-5`}>
            <h2 id="ringkasan-pesanan" className="text-xl leading-7 font-medium text-[#1c1316]">
              {plan.orderTitle}
            </h2>
            <dl className="flex flex-col gap-3.5 text-sm leading-5">
              {plan.orderRows.map(([label, value]) => (
                <div key={label} className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
                  <dt className="shrink-0 font-normal text-[#5c4b50]">{label}</dt>
                  <dd className="font-semibold text-[#1c1316] sm:text-right">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <fieldset className={`${CARD} p-5`}>
            <legend className="sr-only">Metode pembayaran</legend>
            <p aria-hidden="true" className="font-display text-xl leading-7 font-medium text-[#1c1316]">
              Metode pembayaran
            </p>
            <div className="mt-3.5 flex flex-col gap-3">
              {PAYMENT_METHODS.map((option) => (
                <label
                  key={option.id}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#eadfe2] p-4 transition-colors hover:border-[#f5b8c6] has-checked:border-[#9b1b3d] has-checked:bg-[#fdf0f3] has-focus-visible:ring-3 has-focus-visible:ring-[#9b1b3d]/40"
                >
                  <input
                    type="radio"
                    name="metode"
                    value={option.id}
                    checked={method.id === option.id}
                    onChange={() => setMethod(option)}
                    className="size-4 shrink-0 accent-[#9b1b3d] outline-none"
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm leading-5 font-semibold text-[#1c1316]">{option.name}</span>
                    <span className="text-xs leading-4 text-[#5c4b50]">{option.description}</span>
                  </span>
                  <span className="shrink-0 text-xs leading-4 text-[#5c4b50]">
                    {option.fee === 0 ? "Gratis admin" : `+ ${formatRupiah(option.fee)}`}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <section aria-label="Total" className={`${CARD} flex flex-col gap-3 p-5`}>
          <dl className="flex flex-col gap-2 border-b border-[#eadfe2] pb-3 text-sm leading-5">
            <CostRow label={`Paket ${plan.name}`} value={formatRupiah(plan.price)} />
            <CostRow label="Biaya admin" value={formatRupiah(method.fee)} />
            {valletUsed > 0 && <CostRow label="Saldo Vallet" value={`−${formatRupiah(valletUsed)}`} />}
          </dl>
          <p aria-live="polite" className="flex items-center justify-between gap-3 text-[#1c1316]">
            <span className="text-sm leading-5 font-semibold">Total</span>
            <span className="font-display text-2xl leading-8 font-bold">{formatRupiah(total)}</span>
          </p>
          <button type="button" className={`${BUTTON.primary} w-full`} onClick={() => finish("pending")}>
            Lanjutkan pembayaran
          </button>
          <p className="text-xs leading-4 text-[#7d6a70]">{plan.paymentNote}</p>
          <Link
            href="/membership"
            className="self-center rounded text-sm font-semibold text-[#9b1b3d] outline-none hover:underline focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40"
          >
            Ganti paket
          </Link>
        </section>
      </div>
    </>
  );
}

/** Baris dua kolom sama lebar seperti kartu saldo di Figma. */
function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex w-full items-center justify-between gap-2 sm:grid sm:grid-cols-2">
      <span className="text-sm leading-5 font-normal text-[#5c4b50]">{label}</span>
      <span
        className={
          muted
            ? "text-sm leading-5 font-normal text-[#5c4b50]"
            : "text-base leading-6 font-semibold text-[#1c1316]"
        }
      >
        {value}
      </span>
    </div>
  );
}

function CostRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="font-normal text-[#5c4b50]">{label}</dt>
      <dd className="font-semibold text-[#1c1316]">{value}</dd>
    </div>
  );
}

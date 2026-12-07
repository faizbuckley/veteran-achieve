"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CircleAlert, PackageSearch } from "lucide-react";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { StateCard } from "@/components/lomba/StateCard";
import { BUTTON, CARD, FooterArt, PageHeading } from "@/components/membership/parts";
import {
  bookmarkText,
  CHAMPION_COUPON,
  findPaidPlan,
  formatRupiah,
  lobbyText,
  planByCode,
  type PlanCopy,
} from "@/data/membership";
import {
  checkout,
  formatDate,
  getMyMembership,
  getPlans,
  type MyMembership,
  type ServerPlan,
} from "@/lib/membership";

export function CheckoutView() {
  const copy = findPaidPlan(useSearchParams().get("paket"));

  return (
    <div className="relative isolate">
      <PageBackdrop />
      <div className="mx-auto flex max-w-[1160px] flex-col gap-5">
        <PageHeading title="Checkout paket" description="Periksa pesananmu sebelum membayar." />
        {copy ? (
          <CheckoutLoader key={copy.id} copy={copy} />
        ) : (
          <StateCard
            icon={PackageSearch}
            title="Belum ada paket yang dipilih"
            description="Pilih Contender atau Champion dulu, lalu lanjutkan ke pembayaran."
          >
            <Link href="/membership" className={BUTTON.primary}>
              Lihat pilihan paket
            </Link>
          </StateCard>
        )}
        <FooterArt />
      </div>
    </div>
  );
}

type Loaded = { plan: ServerPlan; membership: MyMembership };

function CheckoutLoader({ copy }: { copy: PlanCopy }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getPlans(), getMyMembership()])
      .then(([plans, membership]) => {
        const plan = plans.find((p) => p.code === copy.code);
        if (!plan) throw new Error("Paket ini belum tersedia di server.");
        setData({ plan, membership });
      })
      .catch((e: Error) => setError(e.message));
  }, [copy.code]);

  if (error) {
    return (
      <StateCard icon={CircleAlert} title="Checkout belum bisa dimuat" description={error}>
        <Link href="/membership" className={BUTTON.primary}>
          Kembali ke paket
        </Link>
      </StateCard>
    );
  }
  if (!data) {
    return <div aria-busy="true" aria-label="Memuat pesanan" className="h-72 animate-pulse rounded-2xl bg-white/70" />;
  }
  return <CheckoutForm copy={copy} {...data} />;
}

function CheckoutForm({ copy, plan, membership }: { copy: PlanCopy } & Loaded) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = planByCode(membership.plan.code);
  // Sama dengan aturan server: Champion tidak perlu membeli Captain/Contender.
  const blocked =
    membership.plan.code === "CHAMPION" && copy.code === "PRO"
      ? "Kamu sudah Champion, jadi semua fitur Contender sudah termasuk."
      : null;

  const rows: [string, string][] = [
    ["Masa aktif", `${plan.durationDays} hari sejak pembayaran berhasil`],
    ["Bookmark", bookmarkText(plan.maxBookmarks)],
    ["Lobby aktif", lobbyText(plan.maxActiveLobbies)],
    ...(copy.code === "CHAMPION"
      ? ([
          [
            "Kupon Sesi Mentoring",
            `Satu kupon ${formatRupiah(CHAMPION_COUPON.amount)}, berlaku ${CHAMPION_COUPON.days} hari sejak pembayaran berhasil`,
          ],
        ] as [string, string][])
      : []),
    ["Perpanjangan", "Tidak otomatis. Beli lagi lewat checkout saat dibutuhkan."],
  ];

  async function pay() {
    if (!copy.checkout) return;
    setSubmitting(true);
    setError(null);
    try {
      const order = await checkout(copy.checkout);
      router.push(order.paymentUrl);
    } catch (e) {
      setError((e as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <section aria-labelledby="ringkasan-pesanan" className={`${CARD} flex min-w-0 flex-col gap-3.5 p-5`}>
        <h2 id="ringkasan-pesanan" className="text-xl leading-7 font-medium text-[#1c1316]">
          {copy.name} · {plan.durationDays} hari
        </h2>
        <dl className="flex flex-col gap-3.5 text-sm leading-5">
          {rows.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
              <dt className="shrink-0 font-normal text-[#5c4b50]">{label}</dt>
              <dd className="font-semibold text-[#1c1316] sm:text-right">{value}</dd>
            </div>
          ))}
        </dl>
        {membership.endsAt && !blocked && (
          <p className="rounded-xl bg-[#fdf0f3] px-4 py-3 text-sm leading-5 text-[#7a1530]">
            Paket {current?.name ?? membership.plan.name} kamu masih aktif sampai{" "}
            {formatDate(membership.endsAt)}. Paket baru
            berlaku {plan.durationDays} hari sejak pembayaran ini berhasil, tidak ditambahkan ke sisa masa
            aktif.
          </p>
        )}
      </section>

      <section aria-label="Total" className={`${CARD} flex flex-col gap-3 p-5`}>
        <dl className="flex flex-col gap-2 border-b border-[#eadfe2] pb-3 text-sm leading-5">
          <div className="flex justify-between gap-3">
            <dt className="font-normal text-[#5c4b50]">Paket {copy.name}</dt>
            <dd className="font-semibold text-[#1c1316]">{formatRupiah(plan.price)}</dd>
          </div>
        </dl>
        <p className="flex items-center justify-between gap-3 text-[#1c1316]">
          <span className="text-sm leading-5 font-semibold">Total</span>
          <span className="font-display text-2xl leading-8 font-bold">{formatRupiah(plan.price)}</span>
        </p>
        {(blocked || error) && (
          <p role="alert" className="rounded-xl bg-[#fdf0f3] px-4 py-3 text-sm leading-5 text-[#7a1530]">
            {blocked ?? error}
          </p>
        )}
        <button
          type="button"
          className={`${BUTTON.primary} w-full disabled:pointer-events-none disabled:opacity-60`}
          disabled={submitting || Boolean(blocked)}
          onClick={pay}
        >
          {submitting ? "Membuat pesanan…" : "Lanjutkan pembayaran"}
        </button>
        <p className="text-xs leading-4 text-[#7d6a70]">
          Kamu diarahkan ke halaman pembayaran. Paket aktif setelah server menerima konfirmasi
          pembayaran berhasil.
        </p>
        <Link
          href="/membership"
          className="self-center rounded text-sm font-semibold text-[#9b1b3d] outline-none hover:underline focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40"
        >
          Ganti paket
        </Link>
      </section>
    </div>
  );
}

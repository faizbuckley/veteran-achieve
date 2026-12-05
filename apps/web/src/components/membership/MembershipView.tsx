"use client";

import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { PlanCard } from "@/components/membership/PlanCard";
import { BUTTON, CARD, FooterArt, PageHeading } from "@/components/membership/parts";
import { showToast, Toaster } from "@/components/profile/Toast";
import {
  COMPARISON_ROWS,
  CURRENT_PLAN_ID,
  formatRupiah,
  MENTOR_PRICES,
  PLAN_USAGE,
  PLANS,
} from "@/data/membership";

export function MembershipView() {
  return (
    <div className="relative isolate">
      <PageBackdrop />
      <Toaster />
      <div className="mx-auto flex max-w-[1160px] flex-col gap-5">
        <PageHeading
          title="Paket & Membership"
          description="Pilih paket sesuai kebutuhanmu. Sesi Mentoring dibayar terpisah dan tetap opsional."
          action={
            <button
              type="button"
              onClick={() => showToast("Riwayat transaksi belum tersedia.")}
              className={`${BUTTON.ghost} shrink-0 max-sm:-ml-6`}
            >
              Riwayat transaksi
            </button>
          }
        />

        <section className="relative overflow-hidden rounded-xl border border-[#eadfe2] bg-white px-5 py-4 text-sm leading-5 text-[#1c1316]">
          <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[#ebc55c]" />
          <p className="font-semibold">Paket kamu: Rookie (gratis)</p>
          <p className="mt-0.5 font-normal">
            Naik ke Contender untuk bookmark tanpa batas dan sampai 5 lobby aktif.
          </p>
        </section>

        <ul aria-label="Pemakaian paket" className="grid gap-4 sm:grid-cols-2">
          {PLAN_USAGE.map(({ label, used, limit }) => (
            <li key={label} className={`${CARD} flex flex-col gap-2 p-5`}>
              <p className="text-sm leading-5 font-normal text-[#5c4b50]">{label}</p>
              <p className="font-display text-2xl leading-8 font-bold text-[#1c1316]">
                {used} / {limit}
              </p>
              <div
                role="progressbar"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={limit}
                aria-valuenow={used}
                className="h-2 overflow-hidden rounded-full bg-[#fbf7f7]"
              >
                <div
                  className="h-2 rounded-full bg-[#9b1b3d]"
                  style={{ width: `${(used / limit) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>

        {/* Kolom mengikuti lebar konten (bukan layar) karena sidebar bisa dibuka. Di bawah
            ~330px per kartu, maskot menimpa harga. */}
        <div className="@container">
          <div className="grid gap-5 @min-[700px]:grid-cols-2 @min-[1040px]:grid-cols-3">
            {PLANS.map((plan) => (
              <PlanCard key={plan.id} plan={plan} current={plan.id === CURRENT_PLAN_ID} />
            ))}
          </div>
        </div>

        <p className="text-xs leading-4 text-[#7d6a70]">
          Status paket hanya berubah setelah server menerima konfirmasi pembayaran dari payment
          gateway.
        </p>

        <section
          aria-labelledby="bandingkan-paket"
          className="flex flex-col gap-4 rounded-2xl border border-[#eadfe2] p-4 sm:p-6"
        >
          <h2 id="bandingkan-paket" className="text-2xl leading-8 font-bold text-[#1c1316]">
            Bandingkan paket
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] table-fixed text-left">
              <thead>
                <tr className="bg-[#fdf0f3] text-base leading-6">
                  <th scope="col" className="rounded-l-lg py-2 pr-2 font-semibold text-[#1c1316]">
                    Manfaat
                  </th>
                  {PLANS.map((plan) => (
                    <th
                      key={plan.id}
                      scope="col"
                      className="py-2 pr-2 font-semibold text-[#5c4b50] last:rounded-r-lg"
                    >
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-sm leading-5">
                {COMPARISON_ROWS.map(([benefit, ...values]) => (
                  <tr key={benefit}>
                    <th scope="row" className="py-2 pr-2 font-normal text-[#1c1316]">
                      {benefit}
                    </th>
                    {values.map((value, index) => (
                      <td key={PLANS[index].id} className="py-2 pr-2 font-normal text-[#5c4b50]">
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 className="text-xl leading-7 font-medium text-[#1c1316]">
            Harga Sesi Mentoring per pembeli
          </h3>
          <ul className="grid gap-2 text-sm leading-5 font-normal text-[#5c4b50] sm:grid-cols-3">
            {MENTOR_PRICES.map((mentor) => (
              <li key={mentor.name}>
                {mentor.name} · {formatRupiah(mentor.price)}
              </li>
            ))}
          </ul>
        </section>

        <FooterArt />
      </div>
    </div>
  );
}

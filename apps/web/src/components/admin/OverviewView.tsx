"use client";

import Link from "next/link";
import { useAdminData } from "@/hooks/useAdminData";
import { formatRupiah, getOverview, type OverviewAction } from "@/lib/admin";
import { cn } from "@/lib/utils";
import { planByCode } from "@/data/membership";
import { Card, CardTitle, ErrorState, FOCUS_RING, LoadingState, PageHeader } from "./parts";

const ACTION_LABEL: Record<OverviewAction["kind"], string> = {
  MENTOR_APPLICATION: "Tinjau",
  RESULT_REPORT: "Verifikasi",
  FAILED_TRANSACTION: "Lihat",
  DRAFT_LOMBA: "Lihat",
};

export function OverviewView() {
  const { state, reload } = useAdminData(getOverview);
  const data = state.data;

  return (
    <>
      <PageHeader title="Ringkasan admin" description="Yang perlu ditindak hari ini. Data diperbarui otomatis." />

      {!data && state.status === "loading" && <LoadingState />}
      {!data && state.status === "error" && <ErrorState message={state.message} onRetry={reload} />}

      {data && (
        <>
          <div className="grid w-full grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat value={data.counts.pendingApplications} label="Pengajuan mentor menunggu" href="/admin/pengajuan-mentor" />
            <Stat value={data.counts.pendingResults} label="Hasil lomba menunggu verifikasi" href="/admin/verifikasi-hasil" />
            <Stat value={data.counts.failedTransactions24h} label="Transaksi gagal 24 jam terakhir" href="/admin/transaksi?status=FAILED" />
            <Stat value={data.counts.activeLomba} label="Lomba aktif" href="/admin/lomba" />
          </div>

          <div className="grid w-full grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Card className="w-full gap-0">
              <CardTitle>Perlu tindakan</CardTitle>
              {data.actions.length === 0 ? (
                <p className="pt-3 text-sm text-[#5c4b50]">Semua beres. Tidak ada yang menunggu tindakan.</p>
              ) : (
                <ul className="flex flex-col">
                  {data.actions.map((action) => (
                    <li
                      key={`${action.kind}-${action.id}`}
                      className="flex items-center gap-3 border-b border-[#eadfe2] py-3.5 last:border-b-0"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="truncate text-sm leading-5 font-semibold text-[#1c1316]">{action.title}</p>
                        <p className="truncate text-sm leading-5 text-[#5c4b50]">{action.subtitle}</p>
                      </div>
                      <Link
                        href={action.href}
                        className={cn(
                          "inline-flex h-11 shrink-0 items-center rounded-full border border-[#9b1b3d] px-5 text-base font-semibold text-[#9b1b3d] hover:bg-[#fdf0f3]",
                          FOCUS_RING,
                        )}
                      >
                        {ACTION_LABEL[action.kind]}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="w-full">
              <CardTitle>
                Pembayaran berhasil ·{" "}
                {new Date(data.payments.monthStart).toLocaleDateString("id-ID", { month: "long", timeZone: "Asia/Jakarta" })}
              </CardTitle>
              <p className="font-display text-[32px] leading-10 font-bold text-[#1c1316] md:text-[40px] md:leading-12">{formatRupiah(data.payments.total)}</p>
              {data.payments.byPlan.length === 0 ? (
                <p className="text-sm text-[#5c4b50]">Belum ada pembayaran berhasil bulan ini.</p>
              ) : (
                <dl className="flex flex-col border-t border-[#eadfe2]">
                  {data.payments.byPlan.map((row) => (
                    <div
                      key={row.code}
                      className="flex items-center justify-between gap-3 border-b border-[#eadfe2] py-2.5 text-sm last:border-b-0"
                    >
                      <dt className="flex min-w-0 flex-col">
                        <span className="truncate font-semibold text-[#1c1316]">{planByCode(row.code)?.name ?? row.name}</span>
                        <span className="text-xs text-[#5c4b50]">{row.count} transaksi</span>
                      </dt>
                      <dd className="shrink-0 font-semibold text-[#1c1316]">{formatRupiah(row.amount)}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <p className="text-xs text-[#5c4b50]">Status pembayaran dari konfirmasi payment gateway.</p>
            </Card>
          </div>
        </>
      )}
    </>
  );
}

function Stat({ value, label, href }: { value: number; label: string; href: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex h-full flex-col justify-between gap-2 rounded-2xl border border-[#eadfe2] bg-white p-5 transition hover:border-[#9b1b3d]/60",
        FOCUS_RING,
      )}
    >
      <span className="font-display text-[32px] leading-10 font-bold text-[#1c1316]">{value}</span>
      <span className="text-sm leading-5 text-[#5c4b50]">{label}</span>
    </Link>
  );
}

"use client";

import { useCallback } from "react";
import { useAdminData } from "@/hooks/useAdminData";
import { TRANSACTION_LABEL, formatDayTime, formatRupiah, getTransaction } from "@/lib/admin";
import { TRANSACTION_TONE, itemText } from "./TransactionsView";
import { Badge, Card, CardTitle, ErrorState, LoadingState, PageHeader, TextLink } from "./parts";

const WEBHOOK_STATUS: Record<string, string> = {
  settlement: "berhasil",
  capture: "berhasil",
  deny: "ditolak",
  cancel: "dibatalkan",
  expire: "kedaluwarsa",
  pending: "menunggu",
};

export function TransactionDetailView({ orderId }: { orderId: string }) {
  const loader = useCallback(() => getTransaction(orderId), [orderId]);
  const { state, reload } = useAdminData(loader);
  const t = state.data;

  if (!t) return state.status === "error" ? <ErrorState message={state.message} onRetry={reload} /> : <LoadingState />;

  const last = t.webhooks[0];
  const couponAmount = t.coupon?.amount ?? 0;
  const facts: [string, string][] = [
    ["Nominal", formatRupiah(t.amount)],
    ["Metode", "Simulasi pembayaran internal"],
    ["Dibuat", `${formatDayTime(t.createdAt)} WIB`],
    ["Dibayar", t.paidAt ? `${formatDayTime(t.paidAt)} WIB` : "—"],
    ["Webhook terakhir", last ? `${formatDayTime(last.receivedAt)} · ${WEBHOOK_STATUS[last.status ?? ""] ?? last.status ?? "—"}` : "—"],
    ["Referensi gateway", t.gatewayRef ?? "—"],
  ];

  // Log audit: pembuatan transaksi dan setiap webhook yang diterima, terbaru di atas.
  const log = [
    ...t.webhooks.map((w) => ({
      at: w.receivedAt,
      text: `Sistem · webhook ${WEBHOOK_STATUS[w.status ?? ""] ?? w.status ?? "diterima"}${w.signatureValid ? "" : " (tanda tangan tidak valid)"}`,
    })),
    { at: t.createdAt, text: `${t.user.name} · membuat pembayaran` },
  ];

  return (
    <>
      <TextLink href="/admin/transaksi">← Kembali ke transaksi</TextLink>
      <PageHeader
        title={t.orderId}
        description={`${itemText(t)} · ${t.user.name} (${t.user.email})`}
        badge={<Badge tone={TRANSACTION_TONE[t.status]}>{TRANSACTION_LABEL[t.status]}</Badge>}
      />
      <div className="flex w-full flex-col gap-5 lg:flex-row lg:items-stretch">
        <Card className="min-w-0 flex-1">
          <CardTitle>Rincian</CardTitle>
          <dl className="flex flex-col gap-2 text-sm">
            {facts.map(([label, value]) => (
              <div key={label} className="flex items-start justify-between gap-4">
                <dt className="text-[#5c4b50]">{label}</dt>
                <dd className="text-right font-semibold break-all text-[#1c1316]">{value}</dd>
              </div>
            ))}
          </dl>
          <CardTitle>Log audit</CardTitle>
          <ul className="flex flex-col gap-2 text-sm text-[#1c1316]">
            {log.map((entry, index) => (
              <li key={index}>
                • {formatDayTime(entry.at)} · {entry.text}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="w-full lg:w-[380px]">
          <CardTitle>Tindakan manual</CardTitle>
          <p className="text-sm text-[#5c4b50]">
            Gunakan hanya bila status gateway bermasalah. Setiap tindakan butuh catatan dan tercatat di log.
          </p>
          <p className="text-sm text-[#5c4b50]">Belum ada tindakan manual yang tersedia.</p>
        </Card>
      </div>
      <Card>
        <CardTitle>Rincian pembayaran</CardTitle>
        <p className="text-sm text-[#5c4b50]">
          Harga {formatRupiah(t.amount)} · kupon {formatRupiah(couponAmount)} · Vallet Rp0 · gateway {formatRupiah(t.amount)}
        </p>
        <p className="text-sm text-[#5c4b50]">Status ditetapkan oleh gateway. Transaksi hanya dapat dilihat oleh admin.</p>
        {t.coupon && (
          <p className="text-sm text-[#5c4b50]">
            Transaksi ini menghasilkan kupon mentoring {formatRupiah(t.coupon.amount)}
            {t.coupon.usedAt ? `, dipakai ${formatDayTime(t.coupon.usedAt)}` : `, berlaku sampai ${formatDayTime(t.coupon.expiresAt)}`}.
          </p>
        )}
      </Card>
    </>
  );
}

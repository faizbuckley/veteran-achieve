"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAdminData } from "@/hooks/useAdminData";
import {
  TRANSACTION_LABEL,
  downloadCsv,
  formatDayTime,
  formatRupiah,
  listTransactions,
  type AdminTransaction,
  type TransactionStatus,
} from "@/lib/admin";
import { cn } from "@/lib/utils";
import {
  Badge,
  Card,
  CardTitle,
  Cell,
  DataTable,
  EmptyState,
  ErrorState,
  FOCUS_RING,
  FilterBar,
  FilterChip,
  LoadingState,
  OUTLINE_BUTTON,
  PageHeader,
  Row,
  SearchField,
  useDebounced,
  type BadgeTone,
} from "./parts";

const FILTERS: { value: TransactionStatus | undefined; label: string }[] = [
  { value: undefined, label: "Semua" },
  { value: "PAID", label: "Berhasil" },
  { value: "PENDING", label: "Menunggu" },
  { value: "FAILED", label: "Gagal" },
  { value: "EXPIRED", label: "Kedaluwarsa" },
];

export const TRANSACTION_TONE: Record<TransactionStatus, BadgeTone> = {
  PAID: "brand",
  PENDING: "warn",
  FAILED: "error",
  EXPIRED: "neutral",
};

const COLUMNS = [
  { label: "No. transaksi", className: "w-[200px] shrink-0" },
  { label: "Pengguna" },
  { label: "Item", className: "w-[200px] shrink-0" },
  { label: "Nominal", className: "w-[110px] shrink-0" },
  { label: "Status", className: "w-[120px] shrink-0" },
  { label: "Webhook", className: "w-[130px] shrink-0" },
];

export const itemText = (t: Pick<AdminTransaction, "plan">) =>
  t.plan ? `Langganan · ${t.plan.name}` : "Sesi Mentoring";

const isStatus = (value: string | null): value is TransactionStatus =>
  value === "PAID" || value === "PENDING" || value === "FAILED" || value === "EXPIRED";

export function TransactionsView() {
  const initial = useSearchParams().get("status");
  const [status, setStatus] = useState<TransactionStatus | undefined>(isStatus(initial) ? initial : undefined);
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const loader = useCallback(() => listTransactions({ status, q }), [status, q]);
  const { state, reload } = useAdminData(loader);
  const rows = state.data?.data;

  const exportCsv = () => {
    if (!rows) return;
    downloadCsv(
      "transaksi-veteran-achieve.csv",
      ["No. transaksi", "Pengguna", "Email", "Item", "Nominal", "Status", "Dibuat", "Webhook terakhir"],
      rows.map((t) => [
        t.orderId,
        t.user.name,
        t.user.email,
        itemText(t),
        t.amount,
        TRANSACTION_LABEL[t.status],
        formatDayTime(t.createdAt),
        formatDayTime(t.lastWebhookAt),
      ]),
    );
  };

  return (
    <>
      <PageHeader
        title="Monitoring transaksi"
        description="Read-only. Status hanya berubah lewat webhook gateway; tidak ada tombol ubah status manual."
        action={
          <button type="button" onClick={exportCsv} disabled={!rows || rows.length === 0} className={OUTLINE_BUTTON}>
            Ekspor CSV
          </button>
        }
      />
      <FilterBar>
        <SearchField value={search} onChange={setSearch} placeholder="Cari no. transaksi, nama, atau email" />
        {FILTERS.map((item) => (
          <FilterChip key={item.label} selected={status === item.value} onClick={() => setStatus(item.value)}>
            {item.label}
          </FilterChip>
        ))}
      </FilterBar>

      {!rows && state.status === "loading" && <LoadingState />}
      {state.status === "error" && <ErrorState message={state.message} onRetry={reload} />}
      {rows && rows.length === 0 && <EmptyState title="Belum ada transaksi di sini" description="Transaksi membership muncul setelah pengguna checkout." />}
      {rows && rows.length > 0 && (
        <DataTable columns={COLUMNS}>
          {rows.map((t) => (
            <Row key={t.orderId} className="min-h-12">
              <Cell strong className="w-[200px] shrink-0 truncate">
                <Link
                  href={`/admin/transaksi/${encodeURIComponent(t.orderId)}`}
                  className={cn("rounded text-[#1c1316] underline-offset-2 hover:text-[#9b1b3d] hover:underline", FOCUS_RING)}
                >
                  {t.orderId}
                </Link>
              </Cell>
              <Cell>{t.user.name}</Cell>
              <Cell className="w-[200px] shrink-0">{itemText(t)}</Cell>
              <Cell className="w-[110px] shrink-0">{formatRupiah(t.amount)}</Cell>
              <Cell className="w-[120px] shrink-0">
                <Badge tone={TRANSACTION_TONE[t.status]}>{TRANSACTION_LABEL[t.status]}</Badge>
              </Cell>
              <Cell className="w-[130px] shrink-0">{formatDayTime(t.lastWebhookAt)}</Cell>
            </Row>
          ))}
        </DataTable>
      )}

      {/* Vallet belum dibangun: bagian ini sengaja kosong. */}
      <Card>
        <CardTitle>Penarikan Vallet</CardTitle>
        <p className="text-sm text-[#5c4b50]">Daftar hanya baca. Tidak ada dana yang ditransfer.</p>
        <p className="text-base font-semibold text-[#1c1316]">Belum ada penarikan</p>
      </Card>
    </>
  );
}

"use client";

import { useCallback, useMemo, useState } from "react";
import { showToast } from "@/components/profile/Toast";
import { useAdminData } from "@/hooks/useAdminData";
import {
  TIER_PRICE,
  downloadCsv,
  formatDay,
  formatPeriod,
  formatRupiah,
  listPayouts,
  markPayoutPaid,
  type AdminPayout,
  type PayoutStatus,
} from "@/lib/admin";
import { TIER_LABEL } from "@/lib/mentors";
import {
  Badge,
  Cell,
  DataTable,
  EmptyState,
  ErrorState,
  FilterBar,
  FilterChip,
  InlineError,
  LoadingState,
  OUTLINE_BUTTON,
  PageHeader,
  Row,
  SearchField,
  TextButton,
} from "./parts";

const FILTERS: { value: PayoutStatus | undefined; label: string }[] = [
  { value: undefined, label: "Semua" },
  { value: "BELUM_DIBAYAR", label: "Belum dibayar" },
  { value: "SUDAH_DIBAYAR", label: "Sudah dibayar" },
];

const COLUMNS = [
  { label: "Mentor" },
  { label: "Periode", className: "w-[160px] shrink-0" },
  { label: "Sesi", className: "w-[80px] shrink-0" },
  { label: "Honor (80%)", className: "w-[120px] shrink-0" },
  { label: "Status", className: "w-[130px] shrink-0" },
  { label: "Aksi", className: "w-[150px] shrink-0" },
];

const honorPerSession = (price: number) => Math.round((price * 0.8) / 2);

const mentorText = (p: AdminPayout) => `${p.mentorName} · ${TIER_LABEL[p.mentorTier]}`;

export function PayoutsView() {
  const [status, setStatus] = useState<PayoutStatus | undefined>();
  const [search, setSearch] = useState("");
  const loader = useCallback(() => listPayouts(status), [status]);
  const { state, reload } = useAdminData(loader);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Rekap tidak berhalaman, jadi pencarian cukup di browser.
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.data?.filter((p) => !q || p.mentorName.toLowerCase().includes(q));
  }, [state.data, search]);

  const markPaid = async (payout: AdminPayout) => {
    setBusyId(payout.id);
    setError(null);
    try {
      await markPayoutPaid(payout.id);
      showToast(`Honor ${payout.mentorName} ditandai sudah dibayar.`);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menandai dibayar.");
    } finally {
      setBusyId(null);
    }
  };

  const exportCsv = () => {
    if (!rows) return;
    downloadCsv(
      "rekap-honor-mentor.csv",
      ["Mentor", "Tier", "Periode", "Sesi", "Total sesi", "Potongan platform", "Honor", "Status", "Dibayar"],
      rows.map((p) => [
        p.mentorName,
        TIER_LABEL[p.mentorTier],
        formatPeriod(p.periodStart, p.periodEnd),
        p.sessionCount,
        p.gross,
        p.platformFee,
        p.honorTotal,
        p.status === "SUDAH_DIBAYAR" ? "Sudah dibayar" : "Belum dibayar",
        p.paidAt ? formatDay(p.paidAt) : "",
      ]),
    );
  };

  return (
    <>
      <PageHeader
        title="Rekap honor mentor"
        description={`Rekap Jumat memuat sesi Selesai dan Hangus karena pembeli tidak hadir. Honor per sesi: Buddy ${formatRupiah(
          honorPerSession(TIER_PRICE.BUDDY),
        )}, Ace ${formatRupiah(honorPerSession(TIER_PRICE.ACE))}, Veteran ${formatRupiah(
          honorPerSession(TIER_PRICE.VETERAN),
        )}. Sesi dibatalkan atau refund tidak dihitung.`}
        action={
          <button type="button" onClick={exportCsv} disabled={!rows || rows.length === 0} className={OUTLINE_BUTTON}>
            Ekspor CSV
          </button>
        }
      />
      <FilterBar>
        <SearchField value={search} onChange={setSearch} placeholder="Cari nama mentor" />
        {FILTERS.map((item) => (
          <FilterChip key={item.label} selected={status === item.value} onClick={() => setStatus(item.value)}>
            {item.label}
          </FilterChip>
        ))}
      </FilterBar>
      <InlineError message={error} onDismiss={() => setError(null)} />

      {!rows && state.status === "loading" && <LoadingState />}
      {state.status === "error" && <ErrorState message={state.message} onRetry={reload} />}
      {rows && rows.length === 0 && (
        <EmptyState title="Belum ada rekap honor" description="Rekap dibuat otomatis tiap Jumat dari sesi yang selesai minggu sebelumnya." />
      )}
      {rows && rows.length > 0 && (
        <DataTable columns={COLUMNS}>
          {rows.map((p) => (
            <Row key={p.id} className="min-h-12">
              <Cell strong>{mentorText(p)}</Cell>
              <Cell className="w-[160px] shrink-0">{formatPeriod(p.periodStart, p.periodEnd)}</Cell>
              <Cell className="w-[80px] shrink-0">{p.sessionCount}</Cell>
              <Cell className="w-[120px] shrink-0">{formatRupiah(p.honorTotal)}</Cell>
              <Cell className="w-[130px] shrink-0">
                {p.status === "SUDAH_DIBAYAR" ? <Badge tone="brand">Sudah dibayar</Badge> : <Badge tone="warn">Belum dibayar</Badge>}
              </Cell>
              <Cell className="w-[150px] shrink-0">
                {p.status === "SUDAH_DIBAYAR" ? (
                  `Dibayar ${formatDay(p.paidAt).replace(/ \d{4}$/, "")}`
                ) : (
                  <TextButton onClick={() => markPaid(p)} disabled={busyId === p.id} className="px-0 text-sm text-[#1c1316]">
                    {busyId === p.id ? "Menyimpan..." : "Tandai dibayar"}
                  </TextButton>
                )}
              </Cell>
            </Row>
          ))}
        </DataTable>
      )}
    </>
  );
}

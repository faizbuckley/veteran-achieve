"use client";

import { useState } from "react";
import { Badge, EmptyState, MentorHeading } from "@/components/mentor-dashboard/parts";
import { useMentorQuery } from "@/hooks/useMentorQuery";
import { formatPeriod, getHonor, rupiah, type HonorRow } from "@/lib/mentor-portal";
import { CELL, CELL_STRONG, DataTable, FilterChips, PortalPage, QueryBoundary } from "./parts";

type Filter = "SEMUA" | "BELUM_DIBAYAR" | "SUDAH_DIBAYAR";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "SEMUA", label: "Semua" },
  { key: "BELUM_DIBAYAR", label: "Belum dibayar" },
  { key: "SUDAH_DIBAYAR", label: "Sudah dibayar" },
];

const STATUS: Record<HonorRow["status"], { label: string; tone: "brand" | "warn" | "neutral" }> = {
  BELUM_DIREKAP: { label: "Belum direkap", tone: "neutral" },
  BELUM_DIBAYAR: { label: "Belum dibayar", tone: "warn" },
  SUDAH_DIBAYAR: { label: "Sudah dibayar", tone: "brand" },
};

export function HonorView() {
  return (
    <PortalPage>
      {() => (
        <>
          <MentorHeading
            title="Honor"
            description="Rekap mingguan Jumat–Kamis. Honor per sesi selesai = 80% harga tier ÷ 2 sesi. Admin mentransfer di luar aplikasi lalu menandai sudah dibayar."
          />
          <Honor />
        </>
      )}
    </PortalPage>
  );
}

function Honor() {
  const query = useMentorQuery(getHonor);
  const [filter, setFilter] = useState<Filter>("SEMUA");
  return (
    <>
      <FilterChips label="Filter honor" value={filter} onChange={setFilter} options={FILTERS} />
      <QueryBoundary query={query}>
        {(all) => {
          const rows = filter === "SEMUA" ? all : all.filter((r) => r.status === filter);
          if (rows.length === 0) {
            return (
              <EmptyState
                title={all.length === 0 ? "Belum ada honor" : "Tidak ada rekap dengan status ini"}
                body={
                  all.length === 0
                    ? "Honor muncul setelah ada sesi yang selesai. Rekap dibuat tiap Jumat untuk sesi seminggu sebelumnya."
                    : "Pilih filter lain untuk melihat rekap yang lain."
                }
              />
            );
          }
          return (
            <DataTable
              caption="Rekap honor mingguan"
              rows={rows}
              rowKey={(r) => r.id ?? "berjalan"}
              columns={[
                { label: "Periode", width: "w-[140px]" },
                { label: "Sesi selesai", width: "w-[170px]" },
                { label: "Total harga sesi" },
                { label: "Potongan 20%", width: "w-[160px]" },
                { label: "Status", width: "w-[140px]" },
                { label: "Honor", width: "w-[150px]" },
              ]}
              cells={(r) => [
                <p key="periode" className={CELL_STRONG}>
                  {formatPeriod(r.periodStart, r.periodEnd)}
                  {r.running && " · berjalan"}
                </p>,
                <p key="sesi" className={CELL}>
                  {r.sessionCount} sesi
                </p>,
                <p key="total" className={CELL}>
                  {rupiah(r.gross)}
                </p>,
                <p key="potongan" className={CELL}>
                  {rupiah(r.platformFee)}
                </p>,
                <Badge key="status" tone={STATUS[r.status].tone}>
                  {STATUS[r.status].label}
                </Badge>,
                <p key="honor" className={CELL}>
                  {rupiah(r.honorTotal)}
                </p>,
              ]}
            />
          );
        }}
      </QueryBoundary>
    </>
  );
}

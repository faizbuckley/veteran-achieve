"use client";

import { useState } from "react";
import { Badge, EmptyState, MentorHeading } from "@/components/mentor-dashboard/parts";
import { useMentorQuery } from "@/hooks/useMentorQuery";
import { STAGE_LABEL } from "@/lib/mentor-dashboard";
import { formatDay, getHistory, type HistoryItem } from "@/lib/mentor-portal";
import { CELL, CELL_STRONG, DataTable, FilterChips, PortalPage, QueryBoundary } from "./parts";

type Filter = "SEMUA" | HistoryItem["state"];

const FILTERS: { key: Filter; label: string }[] = [
  { key: "SEMUA", label: "Semua" },
  { key: "SELESAI", label: "Selesai" },
  { key: "HANGUS", label: "Hangus" },
];

export function HistoryView() {
  return (
    <PortalPage>
      {() => (
        <>
          <MentorHeading
            title="Riwayat sesi"
            description="Sesi yang selesai, atau hangus karena pembeli tidak hadir. Ulasan pembeli tampil di profil publikmu."
          />
          <History />
        </>
      )}
    </PortalPage>
  );
}

function History() {
  const query = useMentorQuery(getHistory);
  const [filter, setFilter] = useState<Filter>("SEMUA");
  return (
    <>
      <FilterChips label="Filter riwayat" value={filter} onChange={setFilter} options={FILTERS} />
      <QueryBoundary query={query}>
        {(items) => {
          const rows = filter === "SEMUA" ? items : items.filter((i) => i.state === filter);
          if (rows.length === 0) {
            return (
              <EmptyState
                title={items.length === 0 ? "Belum ada riwayat sesi" : "Tidak ada sesi dengan status ini"}
                body={
                  items.length === 0
                    ? "Sesi yang sudah kamu tandai selesai atau hangus akan tampil di sini."
                    : "Pilih filter lain untuk melihat sesi yang lain."
                }
              />
            );
          }
          return (
            <DataTable
              caption="Riwayat sesi mentoring"
              rows={rows}
              rowKey={(r) => r.id}
              columns={[
                { label: "Tanggal", width: "w-[140px]" },
                { label: "Pembeli", width: "w-[170px]" },
                { label: "Lomba" },
                { label: "Sesi", width: "w-[160px]" },
                { label: "Status", width: "w-[140px]" },
                { label: "Ulasan", width: "w-[150px]" },
              ]}
              cells={(r) => [
                <p key="tgl" className={CELL_STRONG}>
                  {formatDay(r.slot.startsAt)}
                </p>,
                <p key="pembeli" className={CELL}>
                  {r.buyerName}
                  {r.buyerFaculty && ` · ${r.buyerFaculty}`}
                </p>,
                <p key="lomba" className={CELL}>
                  {r.competitionTitle ?? "—"}
                </p>,
                <p key="sesi" className={CELL}>
                  {STAGE_LABEL[r.stage]}
                </p>,
                <Badge key="status" tone={r.state === "SELESAI" ? "brand" : "neutral"}>
                  {r.state === "SELESAI" ? "Selesai" : "Hangus"}
                </Badge>,
                <p key="ulasan" className={CELL}>
                  {r.rating ? `★ ${r.rating}${r.review?.trim() ? ` · “${r.review.trim()}”` : ""}` : "—"}
                </p>,
              ]}
            />
          );
        }}
      </QueryBoundary>
    </>
  );
}

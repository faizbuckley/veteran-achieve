"use client";

import { useState } from "react";
import { showToast } from "@/components/profile/Toast";
import { Badge, EmptyState, MentorHeading } from "@/components/mentor-dashboard/parts";
import { useMentorQuery } from "@/hooks/useMentorQuery";
import { STAGE_LABEL } from "@/lib/mentor-dashboard";
import { formatDay, getHistory, type HistoryItem } from "@/lib/mentor-portal";
import { CELL, CELL_STRONG, DataTable, FilterChips, PortalPage, QueryBoundary } from "./parts";

// TODO: Connect to backend API when available
// Refund (mentor tidak hadir) belum punya status di backend: sesi hanya SELESAI atau HANGUS.
type Filter = "SEMUA" | "REFUND" | HistoryItem["state"];

const FILTERS: { key: Filter; label: string }[] = [
  { key: "SEMUA", label: "Semua" },
  { key: "SELESAI", label: "Selesai" },
  { key: "REFUND", label: "Refund" },
  { key: "HANGUS", label: "Hangus" },
];

// TODO: Connect to backend API when available
// Balasan mentor atas ulasan pembeli belum punya endpoint.
const replyToReview = () => showToast("Balas ulasan belum tersedia di server.");

export function HistoryView() {
  return (
    <PortalPage>
      {() => (
        <>
          <MentorHeading
            title="Riwayat sesi"
            description="Sesi yang selesai, di-refund karena kamu tidak hadir, atau hangus karena pembeli tidak hadir. Ulasan pembeli tampil di profil publikmu."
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
                { label: "Pembeli", width: "w-[186px]" },
                { label: "Lomba" },
                { label: "Sesi", width: "w-[176px]" },
                { label: "Status", width: "w-[156px]" },
                { label: "Ulasan", width: "w-[170px]" },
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
                r.rating ? (
                  <div key="ulasan" className="flex min-w-0 flex-col items-start">
                    <p className={CELL}>{`★ ${r.rating}${r.review?.trim() ? ` · “${r.review.trim()}”` : ""}`}</p>
                    <button
                      type="button"
                      onClick={replyToReview}
                      className="rounded text-sm leading-5 text-[#9b1b3d] underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40"
                    >
                      Balas ulasan
                    </button>
                  </div>
                ) : (
                  <p key="ulasan" className={CELL}>
                    —
                  </p>
                ),
              ]}
            />
          );
        }}
      </QueryBoundary>
    </>
  );
}

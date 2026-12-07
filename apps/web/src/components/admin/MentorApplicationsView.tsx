"use client";

import { useCallback, useState } from "react";
import { useAdminData } from "@/hooks/useAdminData";
import {
  applicantStatus,
  formatDay,
  listApplications,
  type ApplicationStatus,
  type MentorApplicationSummary,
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
  LoadingState,
  PageHeader,
  Row,
  SearchField,
  TextLink,
  useDebounced,
} from "./parts";

const TABS: { status: ApplicationStatus; label: string }[] = [
  { status: "PENDING", label: "Menunggu" },
  { status: "APPROVED", label: "Disetujui" },
  { status: "REJECTED", label: "Ditolak" },
];

const COLUMNS = [
  { label: "Nama" },
  { label: "Status pelamar", className: "w-[190px] shrink-0" },
  { label: "Bidang", className: "w-[200px] shrink-0" },
  { label: "Masuk", className: "w-[120px] shrink-0" },
  { label: "Status", className: "w-[140px] shrink-0" },
  { label: "Aksi", className: "w-[110px] shrink-0" },
];

export function StatusBadge({ app }: { app: Pick<MentorApplicationSummary, "status" | "tier"> }) {
  if (app.status === "PENDING") return <Badge tone="warn">Menunggu</Badge>;
  if (app.status === "REJECTED") return <Badge tone="error">Ditolak</Badge>;
  return <Badge tone="brand">Disetujui{app.tier ? ` · ${TIER_LABEL[app.tier]}` : ""}</Badge>;
}

export function MentorApplicationsView() {
  const [status, setStatus] = useState<ApplicationStatus>("PENDING");
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());

  const loader = useCallback(async () => {
    const [list, pending] = await Promise.all([
      listApplications({ status, q }),
      listApplications({ status: "PENDING", limit: 1 }),
    ]);
    return { list, pendingTotal: pending.meta.total };
  }, [status, q]);
  const { state, reload } = useAdminData(loader);
  const rows = state.data?.list.data;

  return (
    <>
      <PageHeader
        title="Pengajuan mentor"
        description="Tinjau bukti pengalaman, lalu tetapkan tier. Tier dan kriteria tampil publik di profil mentor."
      />
      <FilterBar>
        <SearchField value={search} onChange={setSearch} placeholder="Cari nama atau email" />
        {TABS.map((tab) => (
          <FilterChip key={tab.status} selected={status === tab.status} onClick={() => setStatus(tab.status)}>
            {tab.label}
            {tab.status === "PENDING" && state.data ? ` (${state.data.pendingTotal})` : ""}
          </FilterChip>
        ))}
      </FilterBar>

      {!rows && state.status === "loading" && <LoadingState />}
      {state.status === "error" && <ErrorState message={state.message} onRetry={reload} />}
      {rows && rows.length === 0 && (
        <EmptyState
          title={q ? "Tidak ada pengajuan yang cocok" : "Belum ada pengajuan di sini"}
          description={q ? "Coba kata kunci lain." : "Pengajuan baru dari formulir Daftar Mentor muncul di tab Menunggu."}
        />
      )}
      {rows && rows.length > 0 && (
        <DataTable columns={COLUMNS}>
          {rows.map((app) => (
            <Row key={app.id}>
              <Cell strong>{app.fullName}</Cell>
              <Cell className="w-[190px] shrink-0">{applicantStatus(app)}</Cell>
              <Cell className="w-[200px] shrink-0">{app.fields.join(", ") || "—"}</Cell>
              <Cell className="w-[120px] shrink-0">{formatDay(app.createdAt)}</Cell>
              <Cell className="w-[140px] shrink-0">
                <StatusBadge app={app} />
              </Cell>
              <Cell className="w-[110px] shrink-0">
                <TextLink href={`/admin/pengajuan-mentor/${app.id}`}>{app.status === "PENDING" ? "Tinjau" : "Lihat"}</TextLink>
              </Cell>
            </Row>
          ))}
        </DataTable>
      )}
    </>
  );
}

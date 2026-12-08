"use client";

import { useCallback, useState } from "react";
import { useAdminData } from "@/hooks/useAdminData";
import {
  formatDay,
  listSubmissions,
  type AdminSubmissionRow,
  type SubmissionStatus,
} from "@/lib/admin";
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

const TABS: { status: SubmissionStatus; label: string }[] = [
  { status: "MENUNGGU", label: "Menunggu" },
  { status: "DISETUJUI", label: "Disetujui" },
  { status: "DITOLAK", label: "Ditolak" },
];

const COLUMNS = [
  { label: "Lomba" },
  { label: "Penyelenggara", className: "w-[220px] shrink-0" },
  { label: "Cabang", className: "w-[80px] shrink-0" },
  { label: "Masuk", className: "w-[120px] shrink-0" },
  { label: "Status", className: "w-[140px] shrink-0" },
  { label: "Aksi", className: "w-[110px] shrink-0" },
];

export function SubmissionStatusBadge({ status }: { status: SubmissionStatus }) {
  if (status === "MENUNGGU") return <Badge tone="warn">Menunggu</Badge>;
  if (status === "DITOLAK") return <Badge tone="error">Ditolak</Badge>;
  return <Badge tone="success">Disetujui</Badge>;
}

/** Antrean pengajuan lomba (FR-36, FR-78). Hanya pengajuan yang sudah dikonfirmasi email. */
export function SubmissionsView() {
  const [status, setStatus] = useState<SubmissionStatus>("MENUNGGU");
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());

  const loader = useCallback(async () => {
    const [list, pending] = await Promise.all([
      listSubmissions({ status, q: q || undefined }),
      listSubmissions({ status: "MENUNGGU", limit: 1 }),
    ]);
    return { list, pendingTotal: pending.meta.total };
  }, [status, q]);
  const { state, reload } = useAdminData(loader);
  const rows: AdminSubmissionRow[] | undefined = state.data?.list.data;

  return (
    <>
      <PageHeader
        title="Pengajuan Lomba"
        description="Tinjau pengajuan lomba dari penyelenggara yang sudah mengonfirmasi email. Pengajuan yang disetujui langsung tayang."
      />
      <FilterBar>
        <SearchField value={search} onChange={setSearch} placeholder="Cari judul, perusahaan, atau email" />
        {TABS.map((tab) => (
          <FilterChip key={tab.status} selected={status === tab.status} onClick={() => setStatus(tab.status)}>
            {tab.label}
            {tab.status === "MENUNGGU" && state.data ? ` (${state.data.pendingTotal})` : ""}
          </FilterChip>
        ))}
      </FilterBar>

      {!rows && state.status === "loading" && <LoadingState />}
      {state.status === "error" && <ErrorState message={state.message} onRetry={reload} />}
      {rows && rows.length === 0 && (
        <EmptyState
          title={q ? "Tidak ada pengajuan yang cocok" : "Belum ada pengajuan di sini"}
          description={q ? "Coba kata kunci lain." : "Pengajuan dari formulir Ajukan Lomba muncul setelah email pengaju dikonfirmasi."}
        />
      )}
      {rows && rows.length > 0 && (
        <DataTable columns={COLUMNS} minWidth="min-w-[980px]">
          {rows.map((row) => (
            <Row key={row.id}>
              <Cell strong>{row.title}</Cell>
              <Cell className="w-[220px] shrink-0">
                <span className="block truncate">{row.organizer}</span>
                <span className="block truncate text-xs text-[#5c4b50]">{row.company}</span>
              </Cell>
              <Cell className="w-[80px] shrink-0">{row.trackCount}</Cell>
              <Cell className="w-[120px] shrink-0">{formatDay(row.createdAt)}</Cell>
              <Cell className="w-[140px] shrink-0">
                <SubmissionStatusBadge status={row.status} />
              </Cell>
              <Cell className="w-[110px] shrink-0">
                <TextLink href={`/admin/lomba/pengajuan/${row.id}`}>{row.status === "MENUNGGU" ? "Tinjau" : "Lihat"}</TextLink>
              </Cell>
            </Row>
          ))}
        </DataTable>
      )}
    </>
  );
}

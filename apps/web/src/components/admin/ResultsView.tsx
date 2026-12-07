"use client";

import { useCallback, useState } from "react";
import { showToast } from "@/components/profile/Toast";
import { useAdminData } from "@/hooks/useAdminData";
import {
  RANK_LABEL,
  approveReport,
  formatDay,
  listResultReports,
  rejectReport,
  reportFileUrl,
  type AdminReport,
  type ReportStatus,
} from "@/lib/admin";
import {
  Badge,
  Cell,
  DataTable,
  Dialog,
  DialogActions,
  EmptyState,
  ErrorState,
  FilterBar,
  FilterChip,
  InlineError,
  LoadingState,
  OUTLINE_BUTTON,
  PageHeader,
  ReasonDialog,
  Row,
  SMALL_OUTLINE,
  SMALL_PRIMARY,
  SearchField,
  TextButton,
  TextLink,
  useDebounced,
} from "./parts";

const TABS: { status: ReportStatus; label: string }[] = [
  { status: "PENDING", label: "Menunggu" },
  { status: "APPROVED", label: "Terverifikasi" },
  { status: "REJECTED", label: "Ditolak" },
];

const COLUMNS = [
  { label: "Tim", className: "w-[160px] shrink-0" },
  { label: "Lomba" },
  { label: "Klaim", className: "w-[120px] shrink-0" },
  { label: "Bukti", className: "w-[130px] shrink-0" },
  { label: "Status", className: "w-[130px] shrink-0" },
  { label: "Aksi", className: "w-[200px] shrink-0" },
];

function ReportBadge({ status }: { status: ReportStatus }) {
  if (status === "PENDING") return <Badge tone="warn">Menunggu</Badge>;
  if (status === "APPROVED") return <Badge tone="brand">Terverifikasi</Badge>;
  return <Badge tone="error">Ditolak</Badge>;
}

const claim = (r: AdminReport) => (r.rank ? RANK_LABEL[r.rank] : "—");

export function ResultsView() {
  const [status, setStatus] = useState<ReportStatus>("PENDING");
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const loader = useCallback(async () => {
    const [list, pending] = await Promise.all([
      listResultReports({ status, q }),
      listResultReports({ status: "PENDING", limit: 1 }),
    ]);
    return { list, pendingTotal: pending.meta.total };
  }, [status, q]);
  const { state, reload } = useAdminData(loader);
  const rows = state.data?.list.data;

  const [rejecting, setRejecting] = useState<AdminReport | null>(null);
  const [viewing, setViewing] = useState<AdminReport | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const approve = async (report: AdminReport) => {
    setBusyId(report.id);
    setError(null);
    try {
      await approveReport(report.id);
      showToast(`Klaim ${report.lobby.teamName} terverifikasi dan tampil di profil anggota.`);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memverifikasi.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Verifikasi hasil lomba"
        description="Hasil terverifikasi tampil di profil anggota tim dan menjadi bukti tier mentor."
      />
      <FilterBar>
        <SearchField value={search} onChange={setSearch} placeholder="Cari tim atau lomba" />
        {TABS.map((tab) => (
          <FilterChip key={tab.status} selected={status === tab.status} onClick={() => setStatus(tab.status)}>
            {tab.label}
            {tab.status === "PENDING" && state.data ? ` (${state.data.pendingTotal})` : ""}
          </FilterChip>
        ))}
      </FilterBar>
      <InlineError message={error} onDismiss={() => setError(null)} />

      {!rows && state.status === "loading" && <LoadingState />}
      {state.status === "error" && <ErrorState message={state.message} onRetry={reload} />}
      {rows && rows.length === 0 && (
        <EmptyState
          title={status === "PENDING" ? "Tidak ada klaim yang menunggu" : "Belum ada klaim di sini"}
          description="Klaim hasil akhir dikirim tim dari halaman Lomba Saya."
        />
      )}
      {rows && rows.length > 0 && (
        <DataTable columns={COLUMNS}>
          {rows.map((report) => (
            <Row key={report.id}>
              <Cell strong className="w-[160px] shrink-0">
                {report.lobby.teamName}
              </Cell>
              <Cell>{report.kegiatan.title}</Cell>
              <Cell className="w-[120px] shrink-0">{claim(report)}</Cell>
              <Cell className="w-[130px] shrink-0">
                {report.hasFile ? (
                  <TextLink href={reportFileUrl(report.id)} external>
                    Sertifikat
                  </TextLink>
                ) : (
                  "—"
                )}
              </Cell>
              <Cell className="w-[130px] shrink-0">
                <ReportBadge status={report.status} />
              </Cell>
              <Cell className="flex w-[200px] shrink-0 items-center gap-1.5">
                {report.status === "PENDING" ? (
                  <>
                    <button type="button" onClick={() => setRejecting(report)} disabled={busyId === report.id} className={SMALL_OUTLINE}>
                      Tolak
                    </button>
                    <button type="button" onClick={() => approve(report)} disabled={busyId === report.id} className={SMALL_PRIMARY}>
                      {busyId === report.id ? "..." : "Verifikasi"}
                    </button>
                  </>
                ) : (
                  <TextButton onClick={() => setViewing(report)} className="text-sm">
                    Lihat
                  </TextButton>
                )}
              </Cell>
            </Row>
          ))}
        </DataTable>
      )}

      {rejecting && (
        <ReasonDialog
          title={`Tolak klaim ${rejecting.lobby.teamName}?`}
          description={`Klaim "${claim(rejecting)} ${rejecting.kegiatan.title}". Alasan dikirim ke tim; tim bisa melapor ulang dengan bukti baru.`}
          label="Alasan penolakan"
          confirmLabel="Tolak klaim"
          onClose={() => setRejecting(null)}
          onConfirm={async (reason) => {
            await rejectReport(rejecting.id, reason);
            showToast(`Klaim ${rejecting.lobby.teamName} ditolak.`);
            setRejecting(null);
            reload();
          }}
        />
      )}

      {viewing && (
        <Dialog title={`Klaim ${viewing.lobby.teamName}`} onClose={() => setViewing(null)}>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <Fact label="Lomba" value={viewing.kegiatan.title} />
            <Fact label="Klaim" value={claim(viewing)} />
            <Fact label="Dilaporkan oleh" value={viewing.reportedBy.name} />
            <Fact label="Dikirim" value={formatDay(viewing.createdAt)} />
          </dl>
          <div className="flex items-center gap-2">
            <ReportBadge status={viewing.status} />
          </div>
          {viewing.reviewNote && <p className="text-sm text-[#1c1316]">Alasan: {viewing.reviewNote}</p>}
          <DialogActions>
            {viewing.hasFile && (
              <a href={reportFileUrl(viewing.id)} target="_blank" rel="noreferrer" className={OUTLINE_BUTTON}>
                Buka bukti
              </a>
            )}
            <button type="button" onClick={() => setViewing(null)} className={OUTLINE_BUTTON}>
              Tutup
            </button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-[#5c4b50]">{label}</dt>
      <dd className="font-semibold text-[#1c1316]">{value}</dd>
    </div>
  );
}

"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { showToast } from "@/components/profile/Toast";
import { useAdminData } from "@/hooks/useAdminData";
import {
  deleteKegiatan,
  formatDay,
  formatRupiah,
  kegiatanStatus,
  listKegiatan,
  publishKegiatan,
  type AdminKegiatan,
  type KegiatanJenis,
  type KegiatanStatus,
} from "@/lib/admin";
import { LEVEL_LABEL, MODE_LABEL, REGION_LABEL } from "@/lib/competition-format";
import { cn } from "@/lib/utils";
import {
  Badge,
  Card,
  Cell,
  DataTable,
  Dialog,
  DialogActions,
  EmptyState,
  ErrorState,
  FOCUS_RING,
  FilterBar,
  FilterChip,
  GHOST_BUTTON,
  InlineError,
  LoadingState,
  OUTLINE_BUTTON,
  PRIMARY_BUTTON,
  PageHeader,
  Row,
  SearchField,
  TextButton,
  TextLink,
  useDebounced,
  type BadgeTone,
} from "./parts";

const STATUS_FILTERS: { value: KegiatanStatus | undefined; label: string }[] = [
  { value: undefined, label: "Semua" },
  { value: "AKTIF", label: "Aktif" },
  { value: "DRAF", label: "Draf" },
  { value: "SELESAI", label: "Selesai" },
];

const STATUS_BADGE: Record<KegiatanStatus, { label: string; tone: BadgeTone }> = {
  AKTIF: { label: "Aktif", tone: "brand" },
  DRAF: { label: "Draf", tone: "neutral" },
  SELESAI: { label: "Selesai", tone: "neutral" },
};

const LOMBA_COLUMNS = [
  { label: "Lomba" },
  { label: "Kategori", className: "w-[140px] shrink-0" },
  { label: "Deadline daftar", className: "w-[140px] shrink-0" },
  { label: "Berakhir", className: "w-[130px] shrink-0" },
  { label: "Status", className: "w-[100px] shrink-0" },
  { label: "Aksi", className: "w-[200px] shrink-0" },
];

const SEMINAR_COLUMNS = [
  { label: "Seminar" },
  { label: "Penyelenggara", className: "w-[140px] shrink-0" },
  { label: "Tanggal", className: "w-[140px] shrink-0" },
  { label: "Mode", className: "w-[130px] shrink-0" },
  { label: "Status", className: "w-[100px] shrink-0" },
  { label: "Aksi", className: "w-[200px] shrink-0" },
];

export const publicHref = (item: Pick<AdminKegiatan, "id" | "jenis">) =>
  item.jenis === "LOMBA" ? `/lomba/${encodeURIComponent(item.id)}` : `/seminar/${encodeURIComponent(item.id)}`;

export function KegiatanView() {
  const router = useRouter();
  const params = useSearchParams();
  const jenis: KegiatanJenis = params.get("jenis") === "SEMINAR" ? "SEMINAR" : "LOMBA";
  const freshId = params.get("baru");

  const [status, setStatus] = useState<KegiatanStatus | undefined>();
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const loader = useCallback(() => listKegiatan({ jenis, status, q }), [jenis, status, q]);
  const { state, reload } = useAdminData(loader);
  const rows = state.data?.data;
  const counts = state.data?.meta.counts;
  const fresh = freshId ? rows?.find((item) => item.id === freshId) : undefined;

  const [viewing, setViewing] = useState<AdminKegiatan | null>(null);
  const [deleting, setDeleting] = useState<AdminKegiatan | null>(null);
  const [error, setError] = useState<string | null>(null);

  const switchJenis = (next: KegiatanJenis) => {
    setStatus(undefined);
    router.replace(next === "SEMINAR" ? "/admin/lomba?jenis=SEMINAR" : "/admin/lomba");
  };
  const label = jenis === "LOMBA" ? "lomba" : "seminar";

  return (
    <>
      <PageHeader
        title="Kelola lomba & seminar"
        description={
          jenis === "LOMBA"
            ? "Tanggal berakhir lomba dipakai pada informasi dan alur lomba. Lomba draf belum tampil di Daftar Lomba."
            : "Seminar internal UPNVJ memakai form yang sama dengan lomba, tanpa lobby."
        }
        action={
          <Link href={`/admin/lomba/baru?jenis=${jenis}`} className={PRIMARY_BUTTON}>
            Tambah {label}
          </Link>
        }
      />

      {fresh && (
        <div className="flex flex-wrap gap-2">
          <Link href="/beranda" className={cn(OUTLINE_BUTTON, "h-10 px-4 text-sm")}>
            Lihat Beranda
          </Link>
          <Link href={jenis === "LOMBA" ? "/lomba" : "/seminar"} className={cn(OUTLINE_BUTTON, "h-10 px-4 text-sm")}>
            Lihat Daftar {jenis === "LOMBA" ? "Lomba" : "Seminar"}
          </Link>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <FilterChip selected={jenis === "LOMBA"} onClick={() => switchJenis("LOMBA")}>
          Lomba{counts ? ` (${counts.LOMBA})` : ""}
        </FilterChip>
        <FilterChip selected={jenis === "SEMINAR"} onClick={() => switchJenis("SEMINAR")}>
          Seminar{counts ? ` (${counts.SEMINAR})` : ""}
        </FilterChip>
        <Link href="/admin/lomba/pengajuan" className={cn("rounded-full px-3 py-2 text-sm font-semibold text-[#9b1b3d] hover:bg-[#fdf0f3]", FOCUS_RING)}>
          Pengajuan Lomba
        </Link>
      </div>

      <FilterBar>
        <SearchField value={search} onChange={setSearch} placeholder={`Cari ${label} atau penyelenggara`} />
        {STATUS_FILTERS.map((item) => (
          <FilterChip key={item.label} selected={status === item.value} onClick={() => setStatus(item.value)}>
            {item.label}
          </FilterChip>
        ))}
      </FilterBar>
      <InlineError message={error} onDismiss={() => setError(null)} />

      {fresh && (
        <Card className="flex-row flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="font-display text-xl font-medium text-[#1c1316]">{fresh.title}</h2>
            <p className="text-sm text-[#5c4b50]">{fresh.organizer}</p>
            <p className="text-base font-semibold text-[#9b1b3d]">
              {fresh.published ? "Tayang" : "Draf"} · Ditambahkan admin
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {fresh.published && (
              <Link href={publicHref(fresh)} className={cn(OUTLINE_BUTTON, "h-10 px-4 text-sm")}>
                Lihat di Daftar {jenis === "LOMBA" ? "Lomba" : "Seminar"}
              </Link>
            )}
            <TextButton onClick={() => setViewing(fresh)}>Lihat</TextButton>
            <TextButton onClick={() => setDeleting(fresh)}>Hapus</TextButton>
          </div>
        </Card>
      )}

      {!rows && state.status === "loading" && <LoadingState />}
      {state.status === "error" && <ErrorState message={state.message} onRetry={reload} />}
      {rows && rows.length === 0 && (
        <EmptyState
          title={`Belum ada ${label} di sini`}
          description={q || status ? "Coba kata kunci atau filter lain." : `Tambahkan ${label} pertama lewat tombol Tambah ${label}.`}
        />
      )}
      {rows && rows.length > 0 && (
        <DataTable columns={jenis === "LOMBA" ? LOMBA_COLUMNS : SEMINAR_COLUMNS}>
          {rows.map((item) => {
            const s = kegiatanStatus(item);
            return (
              <Row key={item.id}>
                <Cell strong>{item.title}</Cell>
                {jenis === "LOMBA" ? (
                  <>
                    <Cell className="w-[140px] shrink-0">{item.category?.name ?? "—"}</Cell>
                    <Cell className="w-[140px] shrink-0">{formatDay(item.deadline)}</Cell>
                    <Cell className="w-[130px] shrink-0">{formatDay(item.announcementAt)}</Cell>
                  </>
                ) : (
                  <>
                    <Cell className="w-[140px] shrink-0">{item.organizer}</Cell>
                    <Cell className="w-[140px] shrink-0">{formatDay(item.startsAt)}</Cell>
                    <Cell className="w-[130px] shrink-0">
                      {item.location && item.mode !== "ONLINE" ? `${MODE_LABEL[item.mode]} · ${item.location}` : MODE_LABEL[item.mode]}
                    </Cell>
                  </>
                )}
                <Cell className="w-[100px] shrink-0">
                  <Badge tone={STATUS_BADGE[s].tone}>{STATUS_BADGE[s].label}</Badge>
                </Cell>
                <Cell className="flex w-[200px] shrink-0 items-center gap-1">
                  {s !== "SELESAI" && <TextLink href={`/admin/lomba/${item.id}/ubah`}>Ubah</TextLink>}
                  <TextButton onClick={() => setViewing(item)} className="text-sm">
                    Lihat
                  </TextButton>
                  <TextButton onClick={() => setDeleting(item)} className="text-sm">
                    Hapus
                  </TextButton>
                </Cell>
              </Row>
            );
          })}
        </DataTable>
      )}

      {viewing && (
        <DetailDialog
          item={viewing}
          onClose={() => setViewing(null)}
          onChanged={(updated, message) => {
            showToast(message);
            setViewing(updated);
            reload();
          }}
        />
      )}

      {deleting && (
        <DeleteDialog
          item={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            showToast(`${deleting.title} dihapus.`);
            setDeleting(null);
            if (deleting.id === freshId) router.replace(jenis === "SEMINAR" ? "/admin/lomba?jenis=SEMINAR" : "/admin/lomba");
            reload();
          }}
          onError={(message) => {
            setDeleting(null);
            setError(message);
          }}
        />
      )}
    </>
  );
}

function DetailDialog({
  item,
  onClose,
  onChanged,
}: {
  item: AdminKegiatan;
  onClose: () => void;
  onChanged: (item: AdminKegiatan, message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const s = kegiatanStatus(item);
  const lomba = item.jenis === "LOMBA";

  const togglePublish = async () => {
    setBusy(true);
    setError(null);
    try {
      const updated = await publishKegiatan(item.id, !item.published);
      onChanged(
        { ...item, ...updated },
        updated.published ? `${item.title} diterbitkan dan tampil di Beranda.` : `${item.title} ditarik dari tayangan.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah status tayang.");
    } finally {
      setBusy(false);
    }
  };

  const facts: [string, string][] = lomba
    ? [
        ["Penyelenggara", item.organizer],
        ["Kategori", item.category?.name ?? "—"],
        ["Tingkat", item.tingkat ? LEVEL_LABEL[item.tingkat] : "—"],
        ["Pendaftaran dibuka", formatDay(item.registrationOpenAt)],
        ["Batas pendaftaran", formatDay(item.deadline)],
        ["Pengumuman", formatDay(item.announcementAt)],
        ["Format", `${MODE_LABEL[item.mode]}${item.region ? ` · ${REGION_LABEL[item.region]}` : ""}`],
        ["Peserta", item.tipePeserta === "TIM" ? `Tim ${item.teamSizeMin ?? "?"}–${item.teamSizeMax ?? "?"} orang` : "Individu"],
        ["Biaya", item.fee > 0 ? formatRupiah(item.fee) : "Gratis"],
        ["Hadiah", item.prizePool ? formatRupiah(item.prizePool) : "—"],
        ["Lobby", String(item._count?.lobbies ?? 0)],
      ]
    : [
        ["Penyelenggara", item.organizer],
        ["Pembicara", item.speaker ?? "—"],
        ["Tanggal", formatDay(item.startsAt)],
        ["Format", MODE_LABEL[item.mode]],
        ["Lokasi", item.location ?? "—"],
        ["Biaya", item.fee > 0 ? formatRupiah(item.fee) : "Gratis"],
      ];

  return (
    <Dialog title={`Detail ${lomba ? "lomba" : "seminar"}`} onClose={onClose} busy={busy} width="max-w-[640px]">
      <div className="flex flex-col gap-1">
        <p className="font-display text-xl font-medium text-[#1c1316]">{item.title}</p>
        <p className="text-base font-semibold text-[#9b1b3d]">{STATUS_BADGE[s].label}</p>
      </div>
      <p className="text-sm whitespace-pre-line text-[#5c4b50]">{item.description}</p>
      <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-[#5c4b50]">{label}</dt>
            <dd className="font-semibold text-[#1c1316]">{value}</dd>
          </div>
        ))}
      </dl>
      {lomba && item.requirements && (
        <div>
          <p className="text-xs text-[#5c4b50]">Syarat peserta</p>
          <p className="text-sm whitespace-pre-line text-[#1c1316]">{item.requirements}</p>
        </div>
      )}
      <a href={item.registerUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold break-all text-[#9b1b3d] underline">
        {item.registerUrl}
      </a>
      {error && (
        <p role="alert" className="text-sm font-medium text-[#b42318]">
          {error}
        </p>
      )}
      <DialogActions>
        <button type="button" onClick={onClose} disabled={busy} className={OUTLINE_BUTTON}>
          Tutup
        </button>
        {item.published && s === "AKTIF" && (
          <Link href={publicHref(item)} className={OUTLINE_BUTTON}>
            Lihat sebagai mahasiswa
          </Link>
        )}
        {s !== "SELESAI" && (
          <button type="button" onClick={togglePublish} disabled={busy} className={PRIMARY_BUTTON}>
            {busy ? "Menyimpan..." : item.published ? "Tarik dari tayang" : "Terbitkan"}
          </button>
        )}
      </DialogActions>
    </Dialog>
  );
}

function DeleteDialog({
  item,
  onClose,
  onDeleted,
  onError,
}: {
  item: AdminKegiatan;
  onClose: () => void;
  onDeleted: () => void;
  onError: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try {
      await deleteKegiatan(item.id);
      onDeleted();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Gagal menghapus.");
    }
  };
  return (
    <Dialog
      title={`Hapus ${item.title}?`}
      description="Data dan bookmark-nya ikut terhapus dan tidak bisa dikembalikan. Kegiatan yang sudah punya lobby tidak bisa dihapus; tarik dari tayang saja."
      onClose={onClose}
      busy={busy}
    >
      <DialogActions>
        <button type="button" onClick={onClose} disabled={busy} className={GHOST_BUTTON}>
          Batal
        </button>
        <button type="button" onClick={confirm} disabled={busy} className={PRIMARY_BUTTON}>
          {busy ? "Menghapus..." : "Hapus"}
        </button>
      </DialogActions>
    </Dialog>
  );
}

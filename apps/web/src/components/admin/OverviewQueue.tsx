"use client";

import { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/profile/Toast";
import {
  RANK_LABEL,
  approveReport,
  approveSubmission,
  formatDay,
  rejectReport,
  type Overview,
  type OverviewQueueResult,
} from "@/lib/admin";
import { cn } from "@/lib/utils";
import { CardHead, PANEL, count, relativeTime } from "./OverviewParts";
import { FOCUS_RING, InlineError, ReasonDialog, SMALL_OUTLINE, SMALL_PRIMARY } from "./parts";

type Tab = "lomba" | "mentor" | "results";

const TABS: { key: Tab; label: string }[] = [
  { key: "lomba", label: "Lomba baru" },
  { key: "mentor", label: "Pengajuan mentor" },
  { key: "results", label: "Hasil lomba" },
];

const HEAD: Record<Tab, { caption: (n: number) => string; empty: string; href: string; link: string; columns: [string, string, string] }> = {
  lomba: {
    caption: (n) => `${count(n)} lomba diajukan penyelenggara. Lomba tidak tayang sebelum disetujui.`,
    empty: "Tidak ada pengajuan lomba yang menunggu.",
    href: "/admin/lomba/pengajuan",
    link: "Lihat semua pengajuan lomba",
    columns: ["Lomba", "Tutup daftar", "Diajukan"],
  },
  mentor: {
    caption: (n) => `${count(n)} calon mentor menunggu ditinjau dan diberi tier.`,
    empty: "Tidak ada pengajuan mentor yang menunggu.",
    href: "/admin/pengajuan-mentor",
    link: "Lihat semua pengajuan mentor",
    // Pelamar tidak memilih tier (tier ditetapkan admin saat menyetujui), jadi kolom ini memuat latar pelamar.
    columns: ["Pemohon", "Status", "Diajukan"],
  },
  results: {
    caption: (n) => `${count(n)} klaim hasil lomba menunggu dicocokkan dengan pengumuman resmi.`,
    empty: "Tidak ada klaim hasil lomba yang menunggu.",
    href: "/admin/verifikasi-hasil",
    link: "Lihat semua hasil lomba",
    columns: ["Tim dan lomba", "Peringkat", "Dikirim"],
  },
};

const errorText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

export function QueueCard({ overview, onChanged }: { overview: Overview; onChanged: () => void }) {
  const router = useRouter();
  const tabsId = useId();
  const totals: Record<Tab, number> = {
    lomba: overview.metrics.queue.lomba,
    mentor: overview.metrics.queue.mentor,
    results: overview.metrics.queue.results,
  };
  // Buka tab pertama yang punya antrean, supaya admin langsung melihat yang perlu ditindak.
  const [tab, setTab] = useState<Tab>(() => TABS.find((t) => totals[t.key] > 0)?.key ?? "lomba");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<OverviewQueueResult | null>(null);
  const head = HEAD[tab];
  const now = overview.generatedAt;

  async function approveLomba(id: string, title: string, categoryId: number) {
    setBusyId(id);
    setError(null);
    try {
      const { kegiatanId } = await approveSubmission(id, categoryId);
      showToast(`${title} disetujui dan tayang.`);
      router.push(`/admin/lomba?baru=${encodeURIComponent(kegiatanId)}`);
    } catch (err) {
      setError(errorText(err, "Gagal menyetujui pengajuan lomba."));
      setBusyId(null);
    }
  }

  async function verifyResult(report: OverviewQueueResult) {
    setBusyId(report.id);
    setError(null);
    try {
      await approveReport(report.id);
      showToast(`Klaim ${report.teamName} terverifikasi dan tampil di profil anggota.`);
      onChanged();
    } catch (err) {
      setError(errorText(err, "Gagal memverifikasi klaim."));
    } finally {
      setBusyId(null);
    }
  }

  const rows: ReactNode[] =
    tab === "lomba"
      ? overview.queue.lomba.map((s) => {
          const categoryId = s.suggestedCategoryId;
          return (
          <QueueRow
            key={s.id}
            title={s.title}
            href={`/admin/lomba/pengajuan/${encodeURIComponent(s.id)}`}
            subtitle={[s.organizer, s.category].filter(Boolean).join(" · ")}
            second={s.deadline ? formatDay(s.deadline) : "—"}
            third={relativeTime(s.createdAt, now)}
          >
            <Link href={`/admin/lomba/pengajuan/${encodeURIComponent(s.id)}?aksi=tolak`} className={SMALL_OUTLINE}>
              Tolak
            </Link>
            {categoryId !== null ? (
              <button
                type="button"
                onClick={() => approveLomba(s.id, s.title, categoryId)}
                disabled={busyId !== null}
                className={SMALL_PRIMARY}
              >
                {busyId === s.id ? "Memproses..." : "Setujui"}
              </button>
            ) : (
              // Kategori pengaju belum ada di master: admin memilih kategori di halaman Tinjau.
              <Link
                href={`/admin/lomba/pengajuan/${encodeURIComponent(s.id)}`}
                title="Pilih kategori lomba dulu di halaman tinjauan"
                className={SMALL_PRIMARY}
              >
                Setujui
              </Link>
            )}
          </QueueRow>
          );
        })
      : tab === "mentor"
        ? overview.queue.mentor.map((a) => (
            <QueueRow
              key={a.id}
              title={a.fullName}
              href={`/admin/pengajuan-mentor/${encodeURIComponent(a.id)}`}
              subtitle={[a.fields.slice(0, 2).join(", "), a.currentStatus === "MAHASISWA" ? a.campusName : a.company]
                .filter(Boolean)
                .join(" · ")}
              second={a.currentStatus === "BEKERJA" ? "Praktisi" : "Mahasiswa"}
              third={relativeTime(a.createdAt, now)}
            >
              <Link href={`/admin/pengajuan-mentor/${encodeURIComponent(a.id)}?aksi=tolak`} className={SMALL_OUTLINE}>
                Tolak
              </Link>
              <Link href={`/admin/pengajuan-mentor/${encodeURIComponent(a.id)}`} className={SMALL_PRIMARY}>
                Tinjau
              </Link>
            </QueueRow>
          ))
        : overview.queue.results.map((r) => (
            <QueueRow
              key={r.id}
              title={r.teamName}
              href="/admin/verifikasi-hasil"
              subtitle={r.kegiatanTitle}
              second={r.rank ? RANK_LABEL[r.rank] : "—"}
              third={relativeTime(r.createdAt, now)}
            >
              <button type="button" onClick={() => setRejecting(r)} disabled={busyId !== null} className={SMALL_OUTLINE}>
                Tolak
              </button>
              <button type="button" onClick={() => verifyResult(r)} disabled={busyId !== null} className={SMALL_PRIMARY}>
                {busyId === r.id ? "Memproses..." : "Verifikasi"}
              </button>
            </QueueRow>
          ));

  return (
    <section className={cn(PANEL, "min-w-0 gap-3")}>
      <CardHead title="Antrean verifikasi" caption={head.caption(totals[tab])} href={head.href} linkLabel={head.link} />

      <div role="tablist" aria-label="Jenis antrean" className="flex w-full gap-6 overflow-x-auto border-b border-[#eadfe2]">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            id={`${tabsId}-${t.key}`}
            aria-selected={tab === t.key}
            aria-controls={`${tabsId}-panel`}
            onClick={() => {
              setTab(t.key);
              setError(null);
            }}
            className={cn(
              "-mb-px shrink-0 border-b-2 pt-1 pb-2.5 text-sm leading-5 font-semibold whitespace-nowrap transition",
              FOCUS_RING,
              tab === t.key ? "border-[#9b1b3d] text-[#9b1b3d]" : "border-transparent text-[#5c4b50] hover:text-[#1c1316]",
            )}
          >
            {t.label} · {count(totals[t.key])}
          </button>
        ))}
      </div>

      <InlineError message={error} onDismiss={() => setError(null)} />

      <div id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-${tab}`} className="w-full overflow-x-auto">
        <div role="table" className="flex min-w-[620px] flex-col">
          <div role="row" className="flex items-center gap-4 rounded-lg bg-[#fbf7f7] px-3 py-2 text-xs leading-4 font-medium text-[#5c4b50]">
            <span role="columnheader" className="min-w-0 flex-1">
              {head.columns[0]}
            </span>
            <span role="columnheader" className="w-28 shrink-0">
              {head.columns[1]}
            </span>
            <span role="columnheader" className="w-24 shrink-0">
              {head.columns[2]}
            </span>
            <span role="columnheader" className="w-[188px] shrink-0 text-right">
              Aksi
            </span>
          </div>
          {rows.length > 0 ? (
            rows
          ) : (
            <p role="row" className="px-3 py-8 text-center text-sm leading-5 text-[#5c4b50]">
              <span role="cell">{head.empty}</span>
            </p>
          )}
        </div>
      </div>

      {rejecting && (
        <ReasonDialog
          title={`Tolak klaim ${rejecting.teamName}?`}
          description={`Klaim "${rejecting.rank ? RANK_LABEL[rejecting.rank] : "hasil"} ${rejecting.kegiatanTitle}". Alasan dikirim ke tim; tim bisa melapor ulang dengan bukti baru.`}
          label="Alasan penolakan"
          confirmLabel="Tolak klaim"
          onClose={() => setRejecting(null)}
          onConfirm={async (reason) => {
            await rejectReport(rejecting.id, reason);
            showToast(`Klaim ${rejecting.teamName} ditolak.`);
            setRejecting(null);
            onChanged();
          }}
        />
      )}
    </section>
  );
}

function QueueRow({
  title,
  href,
  subtitle,
  second,
  third,
  children,
}: {
  title: string;
  href: string;
  subtitle: string;
  second: string;
  third: string;
  children: ReactNode;
}) {
  return (
    <div role="row" className="flex items-center gap-4 border-b border-[#eadfe2] p-3 last:border-b-0">
      <div role="cell" className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Link
          href={href}
          className={cn("truncate rounded text-sm leading-5 font-semibold text-[#1c1316] hover:text-[#9b1b3d] hover:underline", FOCUS_RING)}
        >
          {title}
        </Link>
        {subtitle && <span className="truncate text-xs leading-4 font-medium text-[#5c4b50]">{subtitle}</span>}
      </div>
      <span role="cell" className="w-28 shrink-0 text-sm leading-5 text-[#1c1316]">
        {second}
      </span>
      <span role="cell" className="w-24 shrink-0 text-sm leading-5 text-[#5c4b50]">
        {third}
      </span>
      <div role="cell" className="flex w-[188px] shrink-0 items-center justify-end gap-2">
        {children}
      </div>
    </div>
  );
}

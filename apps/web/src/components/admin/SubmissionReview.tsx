"use client";

import { useCallback, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/profile/Toast";
import { useAdminData } from "@/hooks/useAdminData";
import {
  AdminApiError,
  approveSubmission,
  formatDay,
  formatDayTime,
  formatRupiah,
  getCategories,
  getSubmission,
  rejectSubmission,
  type AdminSubmission,
} from "@/lib/admin";
import { cn } from "@/lib/utils";
import {
  Badge,
  Card,
  CardTitle,
  ErrorState,
  INPUT_CLASS,
  InlineError,
  LoadingState,
  OUTLINE_BUTTON,
  PRIMARY_BUTTON,
  PageHeader,
  ReasonDialog,
  TextLink,
} from "./parts";
import { SubmissionStatusBadge } from "./SubmissionsView";

const TINGKAT: Record<AdminSubmission["tingkat"], string> = {
  KAMPUS: "Kampus",
  REGIONAL: "Regional",
  NASIONAL: "Nasional",
  INTERNASIONAL: "Internasional",
};

const MODE: Record<AdminSubmission["tracks"][number]["mode"], string> = {
  ONLINE: "Online",
  OFFLINE: "Offline",
  HYBRID: "Hybrid",
};

const REGION: Record<NonNullable<AdminSubmission["tracks"][number]["region"]>, string> = {
  JABODETABEK: "Jabodetabek",
  JAWA: "Jawa",
  LUAR_JAWA: "Luar Jawa",
};

/** Tinjau satu pengajuan lomba (FR-36, FR-78): data, peringatan lomba mirip, lalu setujui atau tolak. */
export function SubmissionReview({ id }: { id: string }) {
  const loader = useCallback(async () => {
    const [submission, categories] = await Promise.all([getSubmission(id), getCategories()]);
    return { submission, categories };
  }, [id]);
  const { state, reload } = useAdminData(loader);

  if (!state.data) {
    return state.status === "error" ? <ErrorState message={state.message} onRetry={reload} /> : <LoadingState />;
  }
  const { submission, categories } = state.data;
  return (
    <ReviewBody
      key={`${submission.id}-${submission.status}`}
      submission={submission}
      categories={categories}
      onChanged={reload}
    />
  );
}

function ReviewBody({
  submission: s,
  categories,
  onChanged,
}: {
  submission: AdminSubmission;
  categories: { id: number; name: string }[];
  onChanged: () => void;
}) {
  const router = useRouter();
  // Kategori yang dipilih pengaju (per cabang, disimpan sebagai nama) jadi usulan awal untuk admin.
  const suggested = categories.find((c) => c.name === s.tracks[0]?.category);
  const [categoryId, setCategoryId] = useState(suggested ? String(suggested.id) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const pending = s.status === "MENUNGGU";

  async function approve() {
    if (!categoryId) {
      setError("Pilih kategori lomba dulu.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await approveSubmission(s.id, Number(categoryId));
      showToast(`${s.title} disetujui dan tayang.`);
      router.push(`/admin/lomba/${result.kegiatanId}/ubah`);
    } catch (err) {
      // Pesan 409 dari server menyebut kolom yang belum lengkap, sesuai aturan FR-45.
      setError(err instanceof AdminApiError || err instanceof Error ? err.message : "Gagal menyetujui pengajuan.");
      setBusy(false);
    }
  }

  return (
    <>
      <TextLink href="/admin/lomba/pengajuan">Kembali ke antrean</TextLink>
      <PageHeader
        title={s.title}
        description={`Diajukan ${formatDayTime(s.createdAt)} oleh ${s.firstName} ${s.lastName}, ${s.company}.`}
        badge={<SubmissionStatusBadge status={s.status} />}
      />

      {s.similar.length > 0 && pending && (
        <Card className="gap-3 border-[#f2d28b] bg-[#fffbeb]">
          <CardTitle>Lomba yang mirip sudah ada</CardTitle>
          <p className="text-sm text-[#5c4b50]">
            Peringatan saja. Persetujuan tetap bisa dilanjutkan, tetapi cek dulu apakah ini pengajuan ganda.
          </p>
          <ul className="flex flex-col gap-2">
            {s.similar.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-[#1c1316]">{item.title}</span>
                <span className="flex items-center gap-3">
                  <Badge tone={item.published ? "success" : "neutral"}>{item.published ? "Tayang" : "Draf"}</Badge>
                  <TextLink href={`/admin/lomba/${item.id}/ubah`}>Buka</TextLink>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {s.status === "DISETUJUI" && s.kegiatanId && (
        <Card className="gap-2">
          <CardTitle>Sudah disetujui</CardTitle>
          <p className="text-sm text-[#5c4b50]">Lomba ini sudah tayang dari pengajuan tersebut.</p>
          <TextLink href={`/admin/lomba/${s.kegiatanId}/ubah`}>Buka lomba</TextLink>
        </Card>
      )}

      {s.status === "DITOLAK" && (
        <Card className="gap-2">
          <CardTitle>Ditolak</CardTitle>
          <p className="text-sm text-[#5c4b50]">Alasan: {s.rejectReason}</p>
          <p className="text-xs text-[#5c4b50]">Pengaju bisa mengajukan ulang lewat tautan di email, berlaku 30 hari.</p>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="gap-3">
          <CardTitle>Penyelenggara</CardTitle>
          <Facts
            rows={[
              ["Nama", `${s.firstName} ${s.lastName}`],
              ["Perusahaan atau universitas", s.company],
              ["Organisasi", s.organization ?? "—"],
              ["Email kerja", s.workEmail],
              ["WhatsApp", s.phone],
            ]}
          />
        </Card>

        <Card className="gap-3">
          <CardTitle>Lomba</CardTitle>
          <Facts
            rows={[
              ["Penyelenggara", s.organizer],
              ["Tingkat", TINGKAT[s.tingkat]],
              ["Pendaftaran dibuka", formatDay(s.registrationOpenAt)],
              ["Pengumuman", formatDay(s.announcementAt)],
              ["Instagram", s.instagramUrl ?? "—"],
              ["Poster", s.hasPoster ? "Ada, ikut tersimpan saat disetujui" : "Tidak ada"],
            ]}
          />
          <p className="text-sm leading-6 whitespace-pre-line text-[#1c1316]">{s.description}</p>
          {(s.timeline ?? []).length > 0 && (
            <ul className="flex flex-col gap-1 text-sm text-[#5c4b50]">
              {(s.timeline ?? []).map((row, i) => (
                <li key={i}>
                  {row.label} · {formatDay(row.date)}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="gap-4">
        <CardTitle>Cabang ({s.tracks.length})</CardTitle>
        <div className="flex flex-col divide-y divide-[#eadfe2]">
          {s.tracks.map((t) => (
            <div key={t.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#1c1316]">{t.name}</span>
                {t.category && <Badge tone="neutral">{t.category}</Badge>}
              </div>
              <Facts
                rows={[
                  ["Anggota", `${t.minMembers}–${t.maxMembers} orang`],
                  ["Format", t.mode === "ONLINE" ? MODE[t.mode] : `${MODE[t.mode]} · ${t.region ? REGION[t.region] : "—"}`],
                  ["Batas pendaftaran", formatDay(t.deadline)],
                  ["Biaya", t.fee > 0 ? formatRupiah(t.fee) : "Gratis"],
                  ["Hadiah", t.prizePool ? formatRupiah(t.prizePool) : "Tidak disebutkan"],
                  ["Link pendaftaran", t.registerUrl],
                ]}
              />
              <p className="text-sm text-[#5c4b50] whitespace-pre-line">Syarat: {t.requirements}</p>
              {t.description && <p className="text-sm text-[#5c4b50] whitespace-pre-line">{t.description}</p>}
            </div>
          ))}
        </div>
      </Card>

      {pending && (
        <Card className="gap-4">
          <CardTitle>Keputusan</CardTitle>
          <p className="text-sm text-[#5c4b50]">
            Setujui untuk membuat lomba yang langsung tayang di Beranda dengan cabang yang sama. Pengaju mendapat email
            berisi tautan lomba. Tolak untuk mengembalikan pengajuan dengan alasan.
          </p>
          <label className="flex max-w-[360px] flex-col gap-2 text-sm font-semibold text-[#1c1316]">
            Kategori lomba
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={cn(INPUT_CLASS, "h-12 appearance-auto")}
            >
              <option value="">Pilih kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <InlineError message={error} onDismiss={() => setError(null)} />
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => setRejecting(true)} disabled={busy} className={OUTLINE_BUTTON}>
              Tolak
            </button>
            <button type="button" onClick={approve} disabled={busy} className={PRIMARY_BUTTON}>
              {busy ? "Menyetujui..." : "Setujui dan tayangkan"}
            </button>
          </div>
        </Card>
      )}

      {rejecting && (
        <ReasonDialog
          title={`Tolak pengajuan "${s.title}"?`}
          description="Alasan wajib diisi. Pengaju menerima alasan itu lewat email, beserta tautan untuk mengajukan ulang dengan data yang sudah terisi."
          label="Alasan penolakan"
          confirmLabel="Tolak pengajuan"
          onClose={() => setRejecting(false)}
          onConfirm={async (reason) => {
            await rejectSubmission(s.id, reason);
            setRejecting(false);
            showToast(`Pengajuan ${s.title} ditolak.`);
            onChanged();
          }}
        />
      )}

    </>
  );
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-[180px_1fr]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="font-semibold text-[#5c4b50]">{label}</dt>
          <dd className="break-words text-[#1c1316]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

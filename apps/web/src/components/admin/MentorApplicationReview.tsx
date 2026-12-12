"use client";

import { useCallback, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { showToast } from "@/components/profile/Toast";
import { useAdminData } from "@/hooks/useAdminData";
import {
  TIER_PRICE,
  TIERS,
  applicantStatus,
  applicationFileUrl,
  approveApplication,
  formatDay,
  formatRupiah,
  getApplication,
  rejectApplication,
} from "@/lib/admin";
import { TIER_DESCRIPTION, TIER_LABEL, type MentorTier } from "@/lib/mentors";
import { cn } from "@/lib/utils";
import { StatusBadge } from "./MentorApplicationsView";
import {
  Card,
  CardTitle,
  ErrorState,
  FieldLabel,
  GHOST_BUTTON,
  INPUT_CLASS,
  LoadingState,
  OUTLINE_BUTTON,
  PRIMARY_BUTTON,
  PageHeader,
  ReasonDialog,
  TextLink,
} from "./parts";

export function MentorApplicationReview({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const loader = useCallback(() => getApplication(id), [id]);
  const { state, reload } = useAdminData(loader);
  const app = state.data;

  const [tier, setTier] = useState<MentorTier | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Tombol Tolak di Overview membuka halaman ini dengan ?aksi=tolak.
  const [rejecting, setRejecting] = useState(() => params.get("aksi") === "tolak");

  if (!app) {
    return state.status === "error" ? <ErrorState message={state.message} onRetry={reload} /> : <LoadingState />;
  }

  const pending = app.status === "PENDING";
  const chosen = tier ?? app.tier ?? null;
  const subtitle = [applicantStatus(app), app.campusName && app.currentStatus === "MAHASISWA" ? app.campusName : app.company, `masuk ${formatDay(app.createdAt)}`]
    .filter(Boolean)
    .join(" · ");

  const approve = async () => {
    if (!chosen) {
      setError("Pilih tier dulu.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await approveApplication(app.id, { tier: chosen, reason: reason.trim() || undefined });
      showToast(`${app.fullName} disetujui sebagai ${TIER_LABEL[chosen]}.`);
      router.push("/admin/pengajuan-mentor");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyetujui pengajuan.");
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title={app.fullName}
        description={subtitle}
        badge={
          pending ? (
            <span className="rounded-full bg-[#fff6db] px-2.5 py-1 text-xs font-medium text-[#6b4b00]">Menunggu peninjauan</span>
          ) : (
            <StatusBadge app={app} />
          )
        }
      />

      <div className="flex w-full flex-col gap-5 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <Card>
            <CardTitle>Pengalaman &amp; bukti</CardTitle>
            <ul className="flex flex-col gap-2 text-sm text-[#1c1316]">
              {app.achievements.map((item, index) => (
                <li key={index} className="flex gap-2">
                  <span aria-hidden="true">•</span>
                  <span className="whitespace-pre-line">
                    {item.title}
                    {item.evidenceUrl && (
                      <>
                        {" · "}
                        <a href={item.evidenceUrl} target="_blank" rel="noreferrer" className="font-semibold text-[#9b1b3d] underline">
                          tautan bukti
                        </a>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <Info label="Bidang" value={app.fields.join(", ")} />
              {app.availability && <Info label="Ketersediaan" value={app.availability} />}
              {/* Mahasiswa UPNVJ login dan jadi mentor lewat akun kampus; email pribadi cuma tujuan kabar (FR-36, FR-92). */}
              {app.campusEmail ? (
                <>
                  <Info label="Akun login (kampus)" value={app.campusEmail} />
                  {app.nim && <Info label="NIM" value={app.nim} />}
                  <Info label="Email pribadi (tujuan kabar)" value={app.email} />
                </>
              ) : (
                <Info label="Email login & tujuan kabar" value={app.email} />
              )}
              <Info label="WhatsApp" value={app.whatsapp} />
            </dl>
            <div className="flex flex-wrap gap-2 pt-1">
              {app.files.cv && (
                <a href={applicationFileUrl(app.id, "cv")} target="_blank" rel="noreferrer" className={OUTLINE_BUTTON}>
                  Buka CV (PDF)
                </a>
              )}
              {app.files.proof && (
                <a href={applicationFileUrl(app.id, "proof")} target="_blank" rel="noreferrer" className={OUTLINE_BUTTON}>
                  Buka bukti (PDF)
                </a>
              )}
              {app.files.photo && (
                <a href={applicationFileUrl(app.id, "photo")} target="_blank" rel="noreferrer" className={OUTLINE_BUTTON}>
                  Lihat foto
                </a>
              )}
              {app.portfolioUrl && (
                <a href={app.portfolioUrl} target="_blank" rel="noreferrer" className={OUTLINE_BUTTON}>
                  Buka portofolio
                </a>
              )}
            </div>
          </Card>
          <Card>
            <CardTitle>Motivasi</CardTitle>
            <p className="text-sm whitespace-pre-line text-[#1c1316]">“{app.motivation}”</p>
          </Card>
          {app.status === "REJECTED" && app.reviewNote && (
            <Card>
              <CardTitle>Alasan penolakan</CardTitle>
              <p className="text-sm text-[#1c1316]">{app.reviewNote}</p>
            </Card>
          )}
        </div>

        <Card className="w-full gap-4 lg:w-[420px]">
          <CardTitle>{pending ? "Tetapkan tier" : "Tier"}</CardTitle>
          <p className="text-sm text-[#5c4b50]">Pilih berdasarkan bukti. Harga mengikuti tier.</p>
          <div role="radiogroup" aria-label="Tier mentor" className="flex flex-col gap-3">
            {TIERS.map((option) => {
              const selected = chosen === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={!pending}
                  onClick={() => setTier(option)}
                  className={cn(
                    "flex flex-col gap-1 rounded-2xl border px-4 py-3 text-left transition disabled:cursor-default",
                    selected ? "border-[#9b1b3d] bg-[#fdf0f3]" : "border-[#eadfe2] bg-white hover:border-[#9b1b3d]/50",
                  )}
                >
                  <span className="flex items-center justify-between gap-3 text-sm font-semibold">
                    <span className={cn("flex items-center gap-1.5", selected ? "text-[#7a1530]" : "text-[#1c1316]")}>
                      <span
                        aria-hidden="true"
                        className={cn("size-2.5 rounded-full border", selected ? "border-[#7a1530] bg-[#7a1530]" : "border-[#1c1316]")}
                      />
                      {TIER_LABEL[option]}
                    </span>
                    <span className="font-medium text-[#1c1316]">{formatRupiah(TIER_PRICE[option])} / 2 sesi</span>
                  </span>
                  <span className="text-xs text-[#5c4b50]">{TIER_DESCRIPTION[option]}</span>
                </button>
              );
            })}
          </div>

          {chosen && (
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="tier-price">Harga {TIER_LABEL[chosen]} (tetap)</FieldLabel>
              <input id="tier-price" readOnly disabled value={formatRupiah(TIER_PRICE[chosen])} className={INPUT_CLASS} />
              <p className="text-xs text-[#5c4b50]">Harga tetap mengikuti tier.</p>
            </div>
          )}

          {pending && (
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="tier-reason">Alasan tier (tampil publik)</FieldLabel>
              <input
                id="tier-reason"
                value={reason}
                maxLength={300}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Contoh: Juara nasional & juri hackathon; praktisi data 6 tahun."
                className={INPUT_CLASS}
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm font-medium text-[#b42318]">
              {error}
            </p>
          )}

          {pending ? (
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button type="button" onClick={() => setRejecting(true)} disabled={busy} className={GHOST_BUTTON}>
                Tolak
              </button>
              <button type="button" onClick={approve} disabled={busy || !chosen} className={PRIMARY_BUTTON}>
                {busy ? "Menyimpan..." : chosen ? `Setujui sebagai ${TIER_LABEL[chosen]}` : "Pilih tier dulu"}
              </button>
            </div>
          ) : (
            <TextLink href="/admin/mentor">Kelola di Mentor &amp; Tier</TextLink>
          )}
        </Card>
      </div>

      {rejecting && pending && (
        <ReasonDialog
          title={`Tolak pengajuan ${app.fullName}?`}
          description="Alasan wajib diisi dan disimpan di pengajuan. Pelamar bisa mendaftar ulang dengan bukti baru."
          label="Alasan penolakan"
          confirmLabel="Tolak pengajuan"
          onClose={() => setRejecting(false)}
          onConfirm={async (text) => {
            await rejectApplication(app.id, text);
            showToast(`Pengajuan ${app.fullName} ditolak.`);
            router.push("/admin/pengajuan-mentor");
          }}
        />
      )}
    </>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <dt className="text-xs text-[#5c4b50]">{label}</dt>
      <dd className="break-words text-[#1c1316]">{value || "—"}</dd>
    </div>
  );
}

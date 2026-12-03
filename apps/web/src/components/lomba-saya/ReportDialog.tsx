"use client";

import { useState, type FormEvent } from "react";
import { Dialog, fieldClass } from "@/components/tim/parts";
import { Button } from "@/components/ui/button";
import { ApiError, submitReport, type ReportKind } from "@/lib/lobbies";
import { RANK_LABEL } from "@/lib/profile-format";
import type { CompetitionWithTeam } from "@/lib/my-competitions";

// Batas server (apps/api/src/lib/uploads.ts).
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPT = "application/pdf,image/png,image/jpeg";

const SENT: Record<ReportKind, string> = {
  REGISTERED: "Bukti pendaftaran timmu sudah dicatat.",
  STAGE: "Kelolosan tahap timmu sudah dicatat.",
  RESULT: "Hasil akhir menunggu verifikasi admin. Setelah disetujui, tampil di profil semua anggota.",
};

interface ReportDialogProps {
  competition: CompetitionWithTeam;
  /** "register" = bukti pendaftaran; "result" = lolos tahap atau hasil akhir. */
  mode: "register" | "result";
  onClose: () => void;
  /** Dipanggil saat daftar perlu dimuat ulang. */
  onSent: () => void;
}

export function ReportDialog({ competition, mode, onClose, onSent }: ReportDialogProps) {
  const [kind, setKind] = useState<ReportKind>(mode === "register" ? "REGISTERED" : "RESULT");
  const [stageName, setStageName] = useState("");
  const [rank, setRank] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const title = mode === "register" ? "Tandai sudah daftar" : "Lapor hasil lomba";
  const fileRequired = kind !== "STAGE";

  function validate(): string | null {
    if (kind === "STAGE" && stageName.trim().length < 2) return "Isi nama tahap, misalnya Penyisihan.";
    if (kind === "RESULT" && !rank) return "Pilih peringkat.";
    if (fileRequired && !file) {
      return kind === "RESULT" ? "Unggah sertifikat." : "Unggah bukti pendaftaran.";
    }
    if (file && !ACCEPT.split(",").includes(file.type)) return "Format harus PDF, JPG, atau PNG.";
    if (file && file.size > MAX_FILE_BYTES) return "File lebih dari 5 MB. Kompres dulu.";
    return null;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    const problem = validate();
    setError(problem);
    if (problem) return;

    const form = new FormData();
    form.set("kind", kind);
    if (kind === "STAGE") form.set("stageName", stageName.trim());
    if (kind === "RESULT") form.set("rank", rank);
    if (file) form.set("file", file);

    setSending(true);
    try {
      await submitReport(competition.lobby.id, form);
      setSent(true);
      onSent();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Gagal mengirim. Periksa koneksimu.");
      // 409: sudah dilaporkan anggota lain, jadi daftarnya sudah usang.
      if (cause instanceof ApiError && cause.status === 409) onSent();
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <Dialog title={kind === "REGISTERED" ? "Bukti dikirim" : "Laporan dikirim"} onClose={onClose}>
        <p role="status" className="text-sm font-normal text-muted-foreground">
          {SENT[kind]}
        </p>
        <Button variant="pill-outline" size="xl" className="self-start px-6 font-semibold" onClick={onClose}>
          Tutup
        </Button>
      </Dialog>
    );
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
        <p className="text-sm font-semibold text-brand-700">
          {competition.kegiatan.title} · {competition.lobby.teamName}
        </p>
        <p className="text-sm font-normal text-muted-foreground">
          {mode === "register"
            ? "Lampirkan bukti pendaftaran dari penyelenggara."
            : "Pilih hasil yang diraih. Hasil akhir wajib disertai sertifikat untuk diverifikasi."}
        </p>

        {mode === "result" && (
          <fieldset className="flex flex-wrap gap-4 text-sm font-semibold">
            <legend className="sr-only">Jenis laporan</legend>
            {(
              [
                ["RESULT", "Hasil akhir"],
                ["STAGE", "Lolos tahap"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex min-h-9 items-center gap-2">
                <input
                  type="radio"
                  name="kind"
                  checked={kind === value}
                  onChange={() => {
                    setKind(value);
                    setError(null);
                  }}
                  className="accent-primary"
                />
                {label}
              </label>
            ))}
          </fieldset>
        )}

        {kind === "STAGE" && (
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Nama tahap
            <input
              value={stageName}
              maxLength={100}
              onChange={(event) => {
                setStageName(event.target.value);
                setError(null);
              }}
              placeholder="mis. Penyisihan"
              className={fieldClass}
            />
          </label>
        )}

        {kind === "RESULT" && (
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Peringkat
            <select
              value={rank}
              onChange={(event) => {
                setRank(event.target.value);
                setError(null);
              }}
              className={fieldClass}
            >
              <option value="">Pilih peringkat</option>
              {Object.entries(RANK_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="flex flex-col gap-1 rounded-2xl bg-brand-50/60 p-3 text-sm font-semibold">
          {kind === "REGISTERED" ? "Bukti pendaftaran" : "Sertifikat"}
          {!fileRequired && " (opsional)"}
          <span className="text-xs font-normal text-muted-foreground">PDF, JPG, atau PNG, maks. 5 MB</span>
          <input
            type="file"
            accept={ACCEPT}
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setError(null);
            }}
            className="w-full text-sm font-normal file:mr-3 file:rounded-full file:border file:border-primary file:bg-card file:px-3 file:py-1.5 file:font-semibold file:text-primary"
          />
        </label>

        {error && (
          <p role="alert" className="text-sm font-normal text-destructive">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="pill-outline" size="xl" className="px-6 font-semibold" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" variant="pill" size="xl" className="px-6 font-semibold" disabled={sending}>
            {sending ? "Mengirim…" : mode === "register" ? "Kirim bukti" : "Kirim laporan"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

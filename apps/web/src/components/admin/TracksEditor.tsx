"use client";

import { useCallback, useState, type FormEvent } from "react";
import { showToast } from "@/components/profile/Toast";
import { useAdminData } from "@/hooks/useAdminData";
import {
  AdminApiError,
  createTrack,
  deleteTrack,
  formatRupiah,
  listTracks,
  updateTrack,
  type AdminTrack,
  type TrackInput,
} from "@/lib/admin";
import { cn } from "@/lib/utils";
import {
  Card,
  ErrorState,
  FieldLabel,
  GHOST_BUTTON,
  INPUT_CLASS,
  LoadingState,
  OUTLINE_BUTTON,
  PRIMARY_BUTTON,
} from "./parts";

// Cabang lomba tim (FR-45, FR-79). Format, wilayah, dan deadline per cabang belum ada di form ini;
// tetap mengikuti lomba induk sampai frontend cabang selesai.

type Draft = { name: string; minMembers: string; maxMembers: string; fee: string; prizePool: string };

const EMPTY_DRAFT: Draft = { name: "", minMembers: "2", maxMembers: "4", fee: "0", prizePool: "" };

const digits = (value: string) => value.replace(/\D/g, "");

export function TracksEditor({ kegiatanId }: { kegiatanId: string }) {
  const loader = useCallback(() => listTracks(kegiatanId), [kegiatanId]);
  const { state, reload } = useAdminData(loader);

  if (!state.data) {
    return state.status === "error" ? (
      <ErrorState message={state.message} onRetry={reload} />
    ) : (
      <LoadingState label="Memuat cabang..." />
    );
  }
  return <TracksBody kegiatanId={kegiatanId} tracks={state.data} onChanged={reload} />;
}

function TracksBody({
  kegiatanId,
  tracks,
  onChanged,
}: {
  kegiatanId: string;
  tracks: AdminTrack[];
  onChanged: () => void;
}) {
  // `null` berarti form tertutup; `editingId` null berarti membuat cabang baru.
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const openNew = () => {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setError(null);
  };

  const openEdit = (track: AdminTrack) => {
    setEditingId(track.id);
    setDraft({
      name: track.name,
      minMembers: String(track.minMembers),
      maxMembers: String(track.maxMembers),
      fee: String(track.fee),
      prizePool: track.prizePool != null ? String(track.prizePool) : "",
    });
    setError(null);
  };

  const close = () => {
    setDraft(null);
    setEditingId(null);
    setError(null);
  };

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const input: TrackInput = {
      name: draft.name.trim(),
      minMembers: Number(draft.minMembers),
      maxMembers: Number(draft.maxMembers),
      fee: Number(digits(draft.fee) || 0),
      prizePool: draft.prizePool ? Number(digits(draft.prizePool)) : null,
    };
    if (input.minMembers > input.maxMembers) {
      setError("Minimal anggota tidak boleh lebih besar dari maksimal.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (editingId) {
        await updateTrack(kegiatanId, editingId, input);
        showToast(`Cabang ${input.name} disimpan.`);
      } else {
        await createTrack(kegiatanId, input);
        showToast(`Cabang ${input.name} ditambahkan.`);
      }
      close();
      onChanged();
    } catch (err) {
      setError(err instanceof AdminApiError || err instanceof Error ? err.message : "Gagal menyimpan cabang.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(track: AdminTrack) {
    if (!window.confirm(`Hapus cabang "${track.name}"?`)) return;
    try {
      await deleteTrack(kegiatanId, track.id);
      showToast(`Cabang ${track.name} dihapus.`);
      onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menghapus cabang.");
    }
  }

  return (
    <Card className="gap-4 p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-2xl font-bold text-[#1c1316]">Cabang lomba</h2>
          <p className="text-sm text-[#5c4b50]">
            Tiap cabang punya batas anggota tim sendiri. Peserta memilih cabang saat membuat lobby.
          </p>
        </div>
        {draft === null && (
          <button type="button" onClick={openNew} className={cn(OUTLINE_BUTTON, "h-10 px-4 text-sm")}>
            Tambah cabang
          </button>
        )}
      </div>

      {tracks.length === 0 && <p className="text-sm text-[#5c4b50]">Belum ada cabang.</p>}

      <ul className="flex flex-col divide-y divide-[#eadfe2]">
        {tracks.map((track) => {
          const used = track._count.lobbies > 0;
          return (
            <li key={track.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="font-semibold text-[#1c1316]">{track.name}</span>
                <span className="text-sm text-[#5c4b50]">
                  {track.minMembers}–{track.maxMembers} anggota · {track.fee > 0 ? formatRupiah(track.fee) : "Gratis"}
                  {track.prizePool ? ` · Hadiah ${formatRupiah(track.prizePool)}` : ""} · {track._count.lobbies} lobby
                </span>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => openEdit(track)} className={cn(GHOST_BUTTON, "px-3 text-sm")}>
                  Ubah
                </button>
                <button
                  type="button"
                  onClick={() => remove(track)}
                  disabled={used}
                  title={used ? "Cabang sudah dipakai lobby dan tidak bisa dihapus" : undefined}
                  className={cn(GHOST_BUTTON, "px-3 text-sm text-[#b42318]")}
                >
                  Hapus
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {draft && (
        <form onSubmit={save} className="flex flex-col gap-4 border-t border-[#eadfe2] pt-4" noValidate>
          <h3 className="text-base font-semibold text-[#1c1316]">{editingId ? "Ubah cabang" : "Cabang baru"}</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <DraftField label="Nama cabang" required value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
            <DraftField
              label="Biaya pendaftaran"
              placeholder="0 jika gratis"
              inputMode="numeric"
              value={draft.fee}
              onChange={(fee) => setDraft({ ...draft, fee })}
            />
            <DraftField
              label="Minimal anggota"
              required
              inputMode="numeric"
              value={draft.minMembers}
              onChange={(minMembers) => setDraft({ ...draft, minMembers })}
            />
            <DraftField
              label="Maksimal anggota"
              required
              inputMode="numeric"
              value={draft.maxMembers}
              onChange={(maxMembers) => setDraft({ ...draft, maxMembers })}
            />
            <DraftField
              label="Total hadiah (opsional)"
              inputMode="numeric"
              value={draft.prizePool}
              onChange={(prizePool) => setDraft({ ...draft, prizePool })}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm font-medium text-[#b42318]">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" onClick={close} disabled={busy} className={GHOST_BUTTON}>
              Batal
            </button>
            <button type="submit" disabled={busy} className={PRIMARY_BUTTON}>
              {busy ? "Menyimpan..." : editingId ? "Simpan cabang" : "Tambah cabang"}
            </button>
          </div>
        </form>
      )}
    </Card>
  );
}

function DraftField({
  label,
  value,
  onChange,
  required,
  placeholder,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  inputMode?: "numeric" | "text";
}) {
  const id = `track-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <input
        id={id}
        value={value}
        required={required}
        placeholder={placeholder}
        inputMode={inputMode}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT_CLASS}
      />
    </div>
  );
}

"use client";

import { useCallback, useState } from "react";
import { showToast } from "@/components/profile/Toast";
import { useAdminData } from "@/hooks/useAdminData";
import {
  TIER_PRICE,
  TIERS,
  formatRupiah,
  listMentors,
  updateMentor,
  type AdminMentor,
  type MentorFilter,
} from "@/lib/admin";
import { TIER_LABEL, type MentorTier } from "@/lib/mentors";
import { cn } from "@/lib/utils";
import {
  Badge,
  Cell,
  DataTable,
  Dialog,
  DialogActions,
  EmptyState,
  ErrorState,
  FieldLabel,
  FilterBar,
  FilterChip,
  GHOST_BUTTON,
  INPUT_CLASS,
  InlineError,
  LoadingState,
  PRIMARY_BUTTON,
  PageHeader,
  ReasonDialog,
  Row,
  SearchField,
  TextButton,
  useDebounced,
  type BadgeTone,
} from "./parts";

const FILTERS: { value: MentorFilter | undefined; label: string }[] = [
  { value: undefined, label: "Semua" },
  { value: "BUDDY", label: "Buddy" },
  { value: "ACE", label: "Ace" },
  { value: "VETERAN", label: "Veteran" },
  { value: "INACTIVE", label: "Nonaktif" },
];

const TIER_TONE: Record<MentorTier, BadgeTone> = { BUDDY: "neutral", ACE: "brand", VETERAN: "warn" };

const COLUMNS = [
  { label: "Mentor" },
  { label: "Tier", className: "w-[120px] shrink-0" },
  { label: "Harga / tim", className: "w-[150px] shrink-0" },
  { label: "Rating", className: "w-[90px] shrink-0" },
  { label: "Penerimaan", className: "w-[150px] shrink-0" },
  { label: "Aksi", className: "w-[220px] shrink-0" },
];

function acceptance(mentor: AdminMentor) {
  if (!mentor.active) return "Nonaktif";
  return mentor.paused ? "Jeda" : "Aktif";
}

export function MentorsView() {
  const [filter, setFilter] = useState<MentorFilter | undefined>();
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const loader = useCallback(() => listMentors({ q, filter }), [q, filter]);
  const { state, reload } = useAdminData(loader);
  const rows = state.data?.data;

  const [editing, setEditing] = useState<AdminMentor | null>(null);
  const [deactivating, setDeactivating] = useState<AdminMentor | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const activate = async (mentor: AdminMentor) => {
    setBusyId(mentor.id);
    setError(null);
    try {
      await updateMentor(mentor.id, { active: true });
      showToast(`${mentor.name} aktif kembali.`);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengaktifkan mentor.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Mentor & tier"
        description="Ubah tier atau nonaktifkan mentor. Perubahan harga tidak memengaruhi transaksi yang sudah dibayar."
      />
      <FilterBar>
        <SearchField value={search} onChange={setSearch} placeholder="Cari nama mentor" />
        {FILTERS.map((item) => (
          <FilterChip key={item.label} selected={filter === item.value} onClick={() => setFilter(item.value)}>
            {item.label}
          </FilterChip>
        ))}
      </FilterBar>
      <InlineError message={error} onDismiss={() => setError(null)} />

      {!rows && state.status === "loading" && <LoadingState />}
      {state.status === "error" && <ErrorState message={state.message} onRetry={reload} />}
      {rows && rows.length === 0 && (
        <EmptyState
          title="Belum ada mentor di sini"
          description="Mentor muncul setelah pengajuannya disetujui di Pengajuan Mentor."
        />
      )}
      {rows && rows.length > 0 && (
        <DataTable columns={COLUMNS}>
          {rows.map((mentor) => (
            <Row key={mentor.id} className={cn(!mentor.active && "bg-[#fbf7f7]")}>
              <Cell strong>
                <span className="flex flex-col">
                  {mentor.name}
                  <span className="text-xs font-normal text-[#5c4b50]">{mentor.email}</span>
                </span>
              </Cell>
              <Cell className="w-[120px] shrink-0">
                <Badge tone={TIER_TONE[mentor.tier]}>{TIER_LABEL[mentor.tier]}</Badge>
              </Cell>
              <Cell className="w-[150px] shrink-0">{formatRupiah(mentor.price)}</Cell>
              <Cell className="w-[90px] shrink-0">
                {mentor.ratingCount > 0 ? `${mentor.ratingAvg.toFixed(1).replace(".", ",")} · ${mentor.ratingCount}` : "—"}
              </Cell>
              <Cell className="w-[150px] shrink-0">{acceptance(mentor)}</Cell>
              <Cell className="flex w-[220px] shrink-0 flex-wrap items-center gap-1">
                <TextButton onClick={() => setEditing(mentor)}>Ubah tier</TextButton>
                {mentor.active ? (
                  <TextButton onClick={() => setDeactivating(mentor)} className="text-sm text-[#5c4b50]">
                    Nonaktifkan
                  </TextButton>
                ) : (
                  <TextButton onClick={() => activate(mentor)} disabled={busyId === mentor.id} className="text-sm">
                    Aktifkan
                  </TextButton>
                )}
              </Cell>
            </Row>
          ))}
        </DataTable>
      )}

      {editing && (
        <ChangeTierDialog
          mentor={editing}
          onClose={() => setEditing(null)}
          onSaved={(tier) => {
            showToast(`Tier ${editing.name} diubah menjadi ${TIER_LABEL[tier]}.`);
            setEditing(null);
            reload();
          }}
        />
      )}

      {deactivating && (
        <ReasonDialog
          title={`Nonaktifkan ${deactivating.name}?`}
          description="Mentor tidak bisa menerima permintaan baru dan hilang dari direktori. Sesi yang sudah terkonfirmasi tetap berjalan sampai selesai."
          label="Catatan internal (tercatat di log)"
          confirmLabel="Nonaktifkan"
          onClose={() => setDeactivating(null)}
          onConfirm={async (note) => {
            await updateMentor(deactivating.id, { active: false, note });
            showToast(`${deactivating.name} dinonaktifkan.`);
            setDeactivating(null);
            reload();
          }}
        />
      )}
    </>
  );
}

function ChangeTierDialog({
  mentor,
  onClose,
  onSaved,
}: {
  mentor: AdminMentor;
  onClose: () => void;
  onSaved: (tier: MentorTier) => void;
}) {
  const [tier, setTier] = useState<MentorTier>(mentor.tier);
  const [reason, setReason] = useState(mentor.reason ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 3) {
      setError("Isi alasan tier minimal 3 karakter.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updateMentor(mentor.id, { tier, reason: reason.trim() });
      onSaved(tier);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan tier.");
      setBusy(false);
    }
  };

  return (
    <Dialog
      title={`Ubah tier ${mentor.name}`}
      description="Harga baru langsung berlaku untuk transaksi berikutnya. Transaksi yang sudah dibayar tidak berubah."
      onClose={onClose}
      busy={busy}
    >
      <form onSubmit={submit} className="flex flex-col gap-3">
        <div role="radiogroup" aria-label="Tier" className="flex flex-wrap gap-2">
          {TIERS.map((option) => {
            const selected = tier === option;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setTier(option)}
                className={cn(
                  "flex h-11 items-center gap-1.5 rounded-xl border px-4 text-base font-semibold transition",
                  selected ? "border-[#9b1b3d] bg-[#fdf0f3] text-[#7a1530]" : "border-[#eadfe2] text-[#1c1316] hover:border-[#9b1b3d]/50",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn("size-2.5 rounded-full border", selected ? "border-[#7a1530] bg-[#7a1530]" : "border-[#1c1316]")}
                />
                {TIER_LABEL[option]} · {formatRupiah(TIER_PRICE[option])}
              </button>
            );
          })}
        </div>
        <FieldLabel htmlFor="tier-reason" required>
          Alasan tier (tampil publik)
        </FieldLabel>
        <textarea
          id="tier-reason"
          value={reason}
          maxLength={300}
          rows={4}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Ceritakan singkat alasanmu..."
          className={cn(INPUT_CLASS, "min-h-[120px] resize-y")}
        />
        <p className="text-xs text-[#5c4b50]">Tampil di profil publik mentor. Maksimal 300 karakter.</p>
        {error && (
          <p role="alert" className="text-sm font-medium text-[#b42318]">
            {error}
          </p>
        )}
        <DialogActions>
          <button type="button" onClick={onClose} disabled={busy} className={GHOST_BUTTON}>
            Batal
          </button>
          <button type="submit" disabled={busy} className={PRIMARY_BUTTON}>
            {busy ? "Menyimpan..." : "Simpan tier"}
          </button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

"use client";

import { useCallback, useState } from "react";
import { showToast } from "@/components/profile/Toast";
import { useAuth } from "@/context/AuthContext";
import { useAdminData } from "@/hooks/useAdminData";
import { downloadCsv, formatDay, listUsers, setAdminRole, type AdminUser, type Role } from "@/lib/admin";
import { TIER_LABEL } from "@/lib/mentors";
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
  GHOST_BUTTON,
  LoadingState,
  OUTLINE_BUTTON,
  PRIMARY_BUTTON,
  PageHeader,
  Row,
  SearchField,
  TextButton,
  useDebounced,
} from "./parts";

const FILTERS: { value: Role | undefined; label: string }[] = [
  { value: undefined, label: "Semua" },
  { value: "PARTICIPANT", label: "Peserta" },
  { value: "MENTOR", label: "Mentor" },
  { value: "ADMIN", label: "Admin" },
];

const COLUMNS = [
  { label: "Nama" },
  { label: "Peran", className: "w-[250px] shrink-0" },
  { label: "Membership", className: "w-[220px] shrink-0" },
  { label: "Bergabung", className: "w-[110px] shrink-0" },
  { label: "Status akun", className: "w-[120px] shrink-0" },
  { label: "Aksi", className: "w-[80px] shrink-0" },
];

/** "Peserta + Mentor Ace", "Peserta · host Tim Arus Kota", "Admin". */
export function roleText(user: AdminUser) {
  const parts: string[] = [];
  if (user.roles.includes("PARTICIPANT")) parts.push("Peserta");
  if (user.roles.includes("MENTOR")) parts.push(user.mentorTier ? `Mentor ${TIER_LABEL[user.mentorTier]}` : "Mentor");
  if (user.roles.includes("ADMIN")) parts.push("Admin");
  const base = parts.join(" + ") || "—";
  return user.hostedTeams.length > 0 ? `${base} · host ${user.hostedTeams[0]}` : base;
}

const planText = (user: AdminUser) =>
  user.plan.endsAt ? `${user.plan.name} · s.d. ${formatDay(user.plan.endsAt)}` : user.plan.name;

export function UsersView() {
  const [role, setRole] = useState<Role | undefined>();
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const loader = useCallback(() => listUsers({ q, role }), [q, role]);
  const { state, reload } = useAdminData(loader);
  const rows = state.data?.data;
  const [managing, setManaging] = useState<AdminUser | null>(null);

  const exportCsv = () => {
    if (!rows) return;
    downloadCsv(
      "pengguna-veteran-achieve.csv",
      ["Nama", "Email", "Peran", "Membership", "Bergabung"],
      rows.map((u) => [u.name, u.email, roleText(u), planText(u), formatDay(u.createdAt)]),
    );
  };

  return (
    <>
      <PageHeader
        title="Pengguna & akses"
        description="Semua akun, peran (RBAC), dan membership. Ubah peran admin bila ada masalah akses."
        action={
          <button type="button" onClick={exportCsv} disabled={!rows || rows.length === 0} className={OUTLINE_BUTTON}>
            Ekspor CSV
          </button>
        }
      />
      <FilterBar>
        <SearchField value={search} onChange={setSearch} placeholder="Cari nama atau email" />
        {FILTERS.map((item) => (
          <FilterChip key={item.label} selected={role === item.value} onClick={() => setRole(item.value)}>
            {item.label}
          </FilterChip>
        ))}
      </FilterBar>

      {!rows && state.status === "loading" && <LoadingState />}
      {state.status === "error" && <ErrorState message={state.message} onRetry={reload} />}
      {rows && rows.length === 0 && <EmptyState title="Tidak ada pengguna yang cocok" description="Coba kata kunci atau filter lain." />}
      {rows && rows.length > 0 && (
        <DataTable columns={COLUMNS}>
          {rows.map((user) => (
            <Row key={user.id} className="min-h-12">
              <Cell strong>
                <span className="flex flex-col">
                  {user.name}
                  <span className="truncate text-xs font-normal text-[#5c4b50]">{user.email}</span>
                </span>
              </Cell>
              <Cell className="w-[250px] shrink-0">{roleText(user)}</Cell>
              <Cell className="w-[220px] shrink-0">{planText(user)}</Cell>
              <Cell className="w-[110px] shrink-0">{formatDay(user.createdAt)}</Cell>
              <Cell className="w-[120px] shrink-0">
                <Badge tone="brand">Aktif</Badge>
              </Cell>
              <Cell className="w-[80px] shrink-0">
                <TextButton onClick={() => setManaging(user)} className="px-0 text-sm text-[#1c1316]">
                  Kelola
                </TextButton>
              </Cell>
            </Row>
          ))}
        </DataTable>
      )}

      {managing && (
        <ManageDialog
          user={managing}
          onClose={() => setManaging(null)}
          onSaved={(message) => {
            showToast(message);
            setManaging(null);
            reload();
          }}
        />
      )}
    </>
  );
}

function ManageDialog({ user, onClose, onSaved }: { user: AdminUser; onClose: () => void; onSaved: (message: string) => void }) {
  const { user: me } = useAuth();
  const isAdminNow = user.roles.includes("ADMIN");
  const isSelf = me?.id === user.id;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleAdmin = async () => {
    setBusy(true);
    setError(null);
    try {
      await setAdminRole(user.id, !isAdminNow);
      onSaved(isAdminNow ? `Peran admin ${user.name} dicabut.` : `${user.name} sekarang admin.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah peran.");
      setBusy(false);
    }
  };

  return (
    <Dialog title={`Kelola ${user.name}`} description={user.email} onClose={onClose} busy={busy}>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-[#5c4b50]">Peran</dt>
          <dd className="font-semibold text-[#1c1316]">{roleText(user)}</dd>
        </div>
        <div>
          <dt className="text-xs text-[#5c4b50]">Membership</dt>
          <dd className="font-semibold text-[#1c1316]">{planText(user)}</dd>
        </div>
        <div>
          <dt className="text-xs text-[#5c4b50]">Kampus</dt>
          <dd className="font-semibold text-[#1c1316]">{user.campus ?? "Luar kampus"}</dd>
        </div>
        <div>
          <dt className="text-xs text-[#5c4b50]">Bergabung</dt>
          <dd className="font-semibold text-[#1c1316]">{formatDay(user.createdAt)}</dd>
        </div>
      </dl>
      <div className="flex flex-col gap-2 rounded-2xl border border-[#eadfe2] bg-[#fbf7f7] p-4">
        <p className="text-sm font-semibold text-[#1c1316]">Akses Panel Admin</p>
        <p className="text-sm text-[#5c4b50]">
          {isSelf
            ? "Kamu tidak bisa mencabut peran admin dari akunmu sendiri."
            : isAdminNow
              ? "Akun ini bisa membuka Panel Admin. Cabut bila aksesnya tidak lagi diperlukan."
              : "Beri akses Panel Admin hanya untuk pengurus platform."}
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-[#b42318]">
          {error}
        </p>
      )}
      <DialogActions>
        <button type="button" onClick={onClose} disabled={busy} className={GHOST_BUTTON}>
          Tutup
        </button>
        {!isSelf && (
          <button type="button" onClick={toggleAdmin} disabled={busy} className={isAdminNow ? OUTLINE_BUTTON : PRIMARY_BUTTON}>
            {busy ? "Menyimpan..." : isAdminNow ? "Cabut peran admin" : "Jadikan admin"}
          </button>
        )}
      </DialogActions>
    </Dialog>
  );
}

"use client";

import { useCallback, useState, type FormEvent } from "react";
import type { LobbyViewProps } from "@/components/tim/LobbyView";
import { Dialog, fieldClass } from "@/components/tim/parts";
import { Button } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getProfile, KICK_REASONS, searchUsers, type LobbyDetail, type Person, type UserResult } from "@/lib/lobbies";

type ActionProps = Pick<LobbyViewProps, "run" | "busy"> & { onClose: () => void };

export function RejectDialog({ person, run, busy, onClose }: ActionProps & { person: Person }) {
  const [reason, setReason] = useState("");

  return (
    <Dialog title={`Tolak ${person.name}`} onClose={onClose}>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          // Bila gagal, pesannya tampil di halaman.
          await run(`join-requests/${person.userId}/reject`, { reason });
          onClose();
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Alasan singkat
          <input
            required
            minLength={3}
            maxLength={200}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={fieldClass}
          />
        </label>
        <Button type="submit" variant="pill" className="font-semibold" disabled={busy}>
          Tolak permintaan
        </Button>
      </form>
    </Dialog>
  );
}

// `successor`: anggota terlama yang akan jadi host baru; null bila host sendirian (lobby bubar).
export function LeaveDialog({
  teamName,
  successor,
  run,
  busy,
  onClose,
}: ActionProps & { teamName: string; successor: string | null }) {
  return (
    <Dialog title="Keluar dari lobby" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          Keluar dari {teamName}? {successor ? `Host akan pindah ke ${successor}.` : "Lobby akan bubar."}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="pill"
            className="px-6 font-semibold"
            disabled={busy}
            onClick={async () => {
              // Bila gagal, pesannya tampil di halaman.
              await run("leave");
              onClose();
            }}
          >
            Keluar dari lobby
          </Button>
          <Button variant="pill-outline" className="px-6 font-semibold" disabled={busy} onClick={onClose}>
            Batal
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

export function InviteDialog({ roles, run, busy, onClose }: ActionProps & { roles: string[] }) {
  const options = [...new Set(roles)];
  const [role, setRole] = useState(options[0] ?? "");
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<UserResult[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function search(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    try {
      setUsers(await searchUsers(query.trim()));
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  async function invite(user: UserResult) {
    if (await run("invites", { userId: user.id, role })) onClose();
    else setMessage("Undangan gagal dikirim. Pengguna ini mungkin sudah diundang atau sudah menjadi anggota.");
  }

  return (
    <Dialog title="Undang teman" onClose={onClose}>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Sebagai role
        <select value={role} onChange={(e) => setRole(e.target.value)} className={fieldClass}>
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
      <form className="flex gap-2" onSubmit={search}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nama teman"
          aria-label="Nama teman"
          maxLength={100}
          className={fieldClass}
        />
        <Button type="submit" variant="pill-outline" size="xl" className="px-4">
          Cari
        </Button>
      </form>
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
      {users?.length === 0 && <p className="text-sm text-muted-foreground">Tidak ada peserta yang cocok.</p>}
      <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
        {users?.map((user) => (
          <li key={user.id} className="flex items-center justify-between gap-3 text-sm">
            <span>
              {user.name}
              <span className="block text-xs text-muted-foreground">
                {[user.mainRole, user.faculty?.code ?? user.faculty?.name].filter(Boolean).join(" · ")}
              </span>
            </span>
            <Button variant="pill" size="lg" className="px-4" disabled={busy || !role} onClick={() => invite(user)}>
              Undang
            </Button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

export function ProfileDialog({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { state } = useAsyncData(useCallback(() => getProfile(userId), [userId]));
  const profile = state.status === "success" ? state.data : null;

  return (
    <Dialog title={profile?.name ?? "Profil"} onClose={onClose}>
      {state.status === "loading" && (
        <p role="status" className="text-sm text-muted-foreground">
          Memuat profil…
        </p>
      )}
      {state.status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          Profil belum bisa dimuat.
        </p>
      )}
      {profile && (
        <div className="flex flex-col gap-2 text-sm text-muted-foreground">
          <p>
            {[profile.faculty?.name, profile.studyProgram?.name, profile.angkatan && `Angkatan ${profile.angkatan}`]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {profile.skillProfile && (
            <>
              <p>Role utama: {profile.skillProfile.mainRole}</p>
              {profile.skillProfile.skills.length > 0 && <p>Skill: {profile.skillProfile.skills.join(", ")}</p>}
              {profile.skillProfile.portfolio && (
                <a
                  href={profile.skillProfile.portfolio}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline"
                >
                  Portofolio
                </a>
              )}
            </>
          )}
        </div>
      )}
    </Dialog>
  );
}

// FR-94: kick wajib memilih alasan dan menulis keterangan. Alasan dikirim ke yang dikeluarkan.
export function KickDialog({ person, run, busy, onClose }: ActionProps & { person: Pick<Person, "userId" | "name"> }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");

  return (
    <Dialog title={`Keluarkan ${person.name}`} onClose={onClose}>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run(`kick/${person.userId}`, { reason, note })) onClose();
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Alasan
          <select required value={reason} onChange={(e) => setReason(e.target.value)} className={fieldClass}>
            <option value="" disabled>
              Pilih alasan
            </option>
            {KICK_REASONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Keterangan
          <textarea
            required
            minLength={10}
            maxLength={300}
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ceritakan singkat kenapa anggota ini dikeluarkan"
            className={`${fieldClass} h-auto py-3`}
          />
        </label>
        <p className="text-xs text-muted-foreground">
          Alasan dan keterangan dikirim ke anggota yang dikeluarkan dan tercatat di riwayat lobby. Status Siap semua anggota di-reset.
        </p>
        <Button type="submit" variant="pill" className="font-semibold" disabled={busy}>
          Keluarkan anggota
        </Button>
      </form>
    </Dialog>
  );
}

// FR-93: nama dan deskripsi selalu bisa diubah; kapasitas dan role slot kosong hanya sebelum Terkunci.
export function EditLobbyDialog({ lobby, maxSlots, run, busy, onClose }: ActionProps & { lobby: LobbyDetail; maxSlots: number }) {
  const locked = lobby.status === "LOCKED";
  const filled = lobby.filledSlots;
  const [teamName, setTeamName] = useState(lobby.teamName);
  const [description, setDescription] = useState(lobby.description ?? "");
  const [slots, setSlots] = useState(lobby.slots);
  const [roles, setRoles] = useState<string[]>(lobby.openRoles);
  const empty = Math.max(0, slots - filled);
  const visibleRoles = Array.from({ length: empty }, (_, i) => roles[i] ?? "");

  return (
    <Dialog title="Edit lobby" onClose={onClose}>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const body = locked
            ? { teamName, description }
            : { teamName, description, slots, openRoles: visibleRoles.map((r) => r.trim()) };
          if (await run("edit", body)) onClose();
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Nama tim
          <input required minLength={3} maxLength={50} value={teamName} onChange={(e) => setTeamName(e.target.value)} className={fieldClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Deskripsi
          <textarea
            maxLength={500}
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={`${fieldClass} h-auto py-3`}
          />
        </label>
        {locked ? (
          <p className="text-xs text-muted-foreground">Tim sudah terkunci, jadi kapasitas dan role tidak bisa diubah lagi.</p>
        ) : (
          <>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Kapasitas (termasuk host)
              <input
                type="number"
                required
                min={Math.max(2, filled)}
                max={maxSlots}
                value={slots}
                onChange={(e) => setSlots(Number(e.target.value))}
                className={fieldClass}
              />
              <span className="text-xs font-normal text-muted-foreground">
                Minimal {Math.max(2, filled)} (anggota sekarang), maksimal {maxSlots} sesuai cabang lomba.
              </span>
            </label>
            {visibleRoles.map((role, i) => (
              <label key={i} className="flex flex-col gap-1 text-sm font-semibold">
                Role slot kosong {i + 1}
                <input
                  required
                  minLength={2}
                  maxLength={50}
                  value={role}
                  onChange={(e) => {
                    const next = [...visibleRoles];
                    next[i] = e.target.value;
                    setRoles(next);
                  }}
                  className={fieldClass}
                />
              </label>
            ))}
            <p className="text-xs text-muted-foreground">
              Permintaan gabung untuk role yang dihapus otomatis ditolak.
            </p>
          </>
        )}
        <Button type="submit" variant="pill" className="font-semibold" disabled={busy}>
          Simpan perubahan
        </Button>
      </form>
    </Dialog>
  );
}

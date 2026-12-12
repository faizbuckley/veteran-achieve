"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { LobbyViewProps } from "@/components/tim/LobbyView";
import { fieldClass, LobbyHistory, SlotMeter, TeamIcon } from "@/components/tim/parts";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const outline = cn(buttonVariants({ variant: "pill-outline" }), "px-6 font-semibold");

export function MemberLobby({ lobby, run, busy }: LobbyViewProps) {
  const { user } = useAuth();
  const { me } = lobby;
  const isMember = me?.status === "ACCEPTED";
  const invited = me?.status === "PENDING" && me.origin === "INVITE";
  const requested = me?.status === "PENDING" && me.origin === "REQUEST";
  const active = lobby.status !== "LOCKED" && lobby.status !== "DISBANDED";
  const canJoin =
    !isMember && !invited && !requested && (lobby.status === "OPEN" || lobby.status === "READY");
  const myReady = lobby.members.find((m) => m.userId === user?.id)?.ready ?? false;

  return (
    <>
      <header className="flex flex-col items-start gap-5">
        <h1 className="text-3xl font-bold tracking-tight md:text-[40px] md:leading-12">{lobby.teamName}</h1>
        <Link href="/cari-tim" className={outline}>
          Kembali ke daftar lobby
        </Link>
      </header>

      <section className="flex flex-col items-start gap-4 rounded-2xl border border-brand-100 p-6">
        <TeamIcon id={lobby.id} />
        <h2 className="text-2xl font-bold tracking-tight">{lobby.kegiatan.title}</h2>
        {lobby.description && <p className="text-sm text-muted-foreground">{lobby.description}</p>}
        <SlotMeter status={lobby.status} filled={lobby.filledSlots} slots={lobby.slots} />
        <hr className="w-full border-brand-100" />
        {lobby.openRoles.length > 0 && (
          <>
            <h3 className="text-sm font-semibold">Role yang dicari</h3>
            <ul className="flex flex-wrap gap-2">
              {lobby.openRoles.map((role, index) => (
                <li key={index} className="px-2 text-xs text-brand-700">
                  {role}
                </li>
              ))}
            </ul>
          </>
        )}
        <Link href={`/lomba/${lobby.kegiatan.id}`} className={outline}>
          Lihat detail lomba
        </Link>
      </section>

      {me?.status === "KICKED" && me.kick && (
        <p role="status" className="rounded-lg border border-brand-100 bg-card px-4 py-3 text-sm text-muted-foreground">
          Kamu dikeluarkan dari tim ini oleh host. Alasan: {me.kick.reason}.{me.kick.note && ` ${me.kick.note}`}
        </p>
      )}

      {canJoin && (
        <>
          {(me?.status === "REJECTED" || me?.status === "EXPIRED") && (
            <p className="text-sm text-muted-foreground">
              {me.status === "EXPIRED"
                ? "Permintaanmu sebelumnya kedaluwarsa. Kamu boleh mengajukan lagi."
                : `Permintaanmu sebelumnya ditolak${me.reason ? `: ${me.reason}` : "."}`}
            </p>
          )}
          <JoinForm roles={lobby.openRoles} run={run} busy={busy} />
        </>
      )}

      {invited && (
        <Card title={`Kamu diundang sebagai ${me.role}`}>
          <div className="flex gap-2">
            <Button variant="pill" className="px-6 font-semibold" disabled={busy} onClick={() => run("invites/accept")}>
              Terima
            </Button>
            <Button variant="pill-outline" className="px-6 font-semibold" disabled={busy} onClick={() => run("invites/reject")}>
              Tolak
            </Button>
          </div>
        </Card>
      )}

      {requested && (
        <Card title="Menunggu persetujuan host">
          <p className="text-sm text-muted-foreground">Kamu meminta gabung sebagai {me.role}.</p>
          <Button variant="pill-outline" className="px-6 font-semibold" disabled={busy} onClick={() => run("leave")}>
            Batalkan permintaan
          </Button>
        </Card>
      )}

      {isMember && (
        <Card title="Anggota tim">
          <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
            {lobby.members.map((member) => (
              <li key={member.userId}>
                {[member.name, member.isHost && "Host", member.role, member.ready && "Siap", member.email]
                  .filter(Boolean)
                  .join(" · ")}
              </li>
            ))}
          </ul>
          {active && (
            <div className="flex flex-wrap gap-2">
              {lobby.status !== "OPEN" && (
                <Button variant="pill" className="px-6 font-semibold" disabled={busy} onClick={() => run("ready", { ready: !myReady })}>
                  {myReady ? "Batal Siap" : "Siap"}
                </Button>
              )}
              <Button
                variant="pill-outline"
                className="px-6 font-semibold"
                disabled={busy}
                onClick={() => {
                  if (window.confirm(`Keluar dari ${lobby.teamName}?`)) void run("leave");
                }}
              >
                Keluar dari lobby
              </Button>
            </div>
          )}
        </Card>
      )}

      {isMember && <LobbyHistory history={lobby.history} />}
    </>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col items-start gap-3 rounded-2xl border border-brand-100 bg-card p-5">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function JoinForm({ roles, run, busy }: { roles: string[] } & Pick<LobbyViewProps, "run" | "busy">) {
  const options = [...new Set(roles)];
  const [role, setRole] = useState("");
  const [note, setNote] = useState("");
  const selected = options.includes(role) ? role : options[0];

  return (
    <Card title="Minta gabung">
      <form
        className="flex w-full max-w-xl flex-col items-start gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void run("join-requests", { role: selected, note });
        }}
      >
        <label className="flex w-full flex-col gap-1 text-sm font-semibold">
          Role
          <select value={selected} onChange={(e) => setRole(e.target.value)} className={fieldClass}>
            {options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
        <label className="flex w-full flex-col gap-1 text-sm font-semibold">
          Catatan perkenalan
          <textarea
            required
            minLength={20}
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ceritakan kemampuanmu, 20 sampai 300 karakter. Jangan cantumkan kontak pribadi."
            className={cn(fieldClass, "h-28 py-3")}
          />
        </label>
        <Button type="submit" variant="pill" className="px-6 font-semibold" disabled={busy}>
          Kirim permintaan
        </Button>
      </form>
    </Card>
  );
}

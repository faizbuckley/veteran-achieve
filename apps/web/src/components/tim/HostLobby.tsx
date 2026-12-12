"use client";

// "Lobby Saya": tampilan host.
import Link from "next/link";
import { useCallback, useState } from "react";
import {
  EditLobbyDialog,
  InviteDialog,
  KickDialog,
  LeaveDialog,
  ProfileDialog,
  RejectDialog,
} from "@/components/tim/HostDialogs";
import { LobbyHistory } from "@/components/tim/parts";
import type { LobbyViewProps } from "@/components/tim/LobbyView";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getEvent, type Person } from "@/lib/lobbies";
import { cn } from "@/lib/utils";

const outline = cn(buttonVariants({ variant: "pill-outline" }), "self-start px-6 font-semibold");
const listRoles = new Intl.ListFormat("id-ID", { type: "conjunction" });

type OpenDialog =
  | { type: "invite" | "edit" | "leave" }
  | { type: "profile" | "reject"; person: Person }
  | { type: "kick"; person: Pick<Person, "userId" | "name"> };

export function HostLobby({ lobby, run, busy }: LobbyViewProps) {
  const eventId = lobby.kegiatan.id;
  const { state } = useAsyncData(useCallback(() => getEvent(eventId), [eventId]));
  const event = state.status === "success" ? state.data : null;
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const close = () => setDialog(null);

  const locked = lobby.status === "LOCKED";
  const allReady = lobby.members.every((m) => m.ready);
  const hostReady = lobby.members.find((m) => m.isHost)?.ready ?? false;
  // Backend mengurutkan anggota dari yang terlama gabung; itulah penerus host.
  const successor = lobby.members.find((m) => !m.isHost)?.name ?? null;

  return (
    <>
      <header className="flex flex-col items-start gap-4">
        <Link href="/cari-tim" className={outline}>
          Kembali ke Cari Tim
        </Link>
        {event?.category && <p className="text-sm text-muted-foreground">{event.category.name}</p>}
        <h1 className="text-3xl font-bold tracking-tight md:text-[40px] md:leading-12">Lobby Saya</h1>
        <div className="flex flex-col gap-2 text-sm text-muted-foreground">
          <p>{lobby.teamName}</p>
          <p>{lobby.kegiatan.title}</p>
          {lobby.openRoles.length > 0 && <p>{listRoles.format(lobby.openRoles)}</p>}
        </div>
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm text-muted-foreground">{lobby.slots} anggota</p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/lomba/${eventId}`} className={outline}>
              Detail lomba
            </Link>
            <Button variant="pill-outline" className="px-6 font-semibold" disabled={busy} onClick={() => setDialog({ type: "edit" })}>
              Edit lobby
            </Button>
          </div>
        </div>
      </header>

      <section className="flex flex-col gap-3 rounded-2xl border border-brand-100 bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-2">
            <h2 className="text-xl font-semibold">Anggota tim</h2>
            <p className="text-sm text-muted-foreground">
              {lobby.filledSlots} anggota terisi · Minimal {event?.teamSizeMin ?? 2} anggota
              {locked && " · Tim terkunci"}
            </p>
          </div>
          {!locked && lobby.status !== "FULL" && (
            <Button variant="pill-outline" className="px-6 font-semibold" onClick={() => setDialog({ type: "invite" })}>
              Undang teman
            </Button>
          )}
        </div>
        <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
          {lobby.members.map((member) => (
            <li key={member.userId} className="flex flex-wrap items-center gap-2">
              <span>
                {[member.name, member.isHost && "Host", member.role, member.ready && "Siap", !member.isHost && member.email]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              {!member.isHost && !locked && (
                <button
                  type="button"
                  disabled={busy}
                  className="text-xs font-semibold text-primary hover:underline"
                  onClick={() => setDialog({ type: "kick", person: member })}
                >
                  Keluarkan
                </button>
              )}
            </li>
          ))}
        </ul>
        {!locked && lobby.status !== "OPEN" && (
          <div className="flex flex-wrap gap-2">
            <Button variant="pill-outline" className="px-6 font-semibold" disabled={busy} onClick={() => run("ready", { ready: !hostReady })}>
              {hostReady ? "Batal Siap" : "Siap"}
            </Button>
            <Button variant="pill" className="px-6 font-semibold" disabled={busy || !allReady} onClick={() => run("lock")}>
              Kunci tim
            </Button>
          </div>
        )}
      </section>

      {lobby.pending?.map((person) => (
        <section key={person.userId} className="flex flex-col items-start gap-3 rounded-2xl border border-brand-100 bg-card p-5">
          <div className="flex w-full flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-2">
              <h2 className="text-xl font-semibold">{person.name}</h2>
              <p className="text-sm text-muted-foreground">
                {[person.role, person.faculty?.code ?? person.faculty?.name, person.studyProgram?.name]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <Button variant="pill-outline" className="px-6 font-semibold" onClick={() => setDialog({ type: "profile", person })}>
              Lihat profil
            </Button>
          </div>
          {person.note && <p className="text-sm text-muted-foreground">{person.note}</p>}
          {person.origin === "REQUEST" ? (
            <div className="flex gap-2">
              <Button variant="pill" className="px-6 font-semibold" disabled={busy} onClick={() => run(`join-requests/${person.userId}/accept`)}>
                Terima
              </Button>
              <Button variant="pill-outline" className="px-6 font-semibold" disabled={busy} onClick={() => setDialog({ type: "reject", person })}>
                Tolak
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-muted-foreground">Menunggu jawaban undangan</span>
              <Button variant="pill-outline" className="px-6 font-semibold" disabled={busy} onClick={() => run(`kick/${person.userId}`)}>
                Batalkan undangan
              </Button>
            </div>
          )}
        </section>
      ))}

      {!locked && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="pill-outline"
            className="px-6 font-semibold"
            disabled={busy}
            onClick={() => setDialog({ type: "leave" })}
          >
            Keluar dari lobby
          </Button>
          <Button
            variant="pill-outline"
            className="px-6 font-semibold"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Bubarkan ${lobby.teamName}? Tindakan ini tidak bisa dibatalkan.`)) {
                void run("disband");
              }
            }}
          >
            Bubarkan lobby
          </Button>
        </div>
      )}

      <LobbyHistory history={lobby.history} />

      {dialog?.type === "invite" && <InviteDialog roles={lobby.openRoles} run={run} busy={busy} onClose={close} />}
      {dialog?.type === "leave" && (
        <LeaveDialog teamName={lobby.teamName} successor={successor} run={run} busy={busy} onClose={close} />
      )}
      {dialog?.type === "profile" && <ProfileDialog userId={dialog.person.userId} onClose={close} />}
      {dialog?.type === "reject" && <RejectDialog person={dialog.person} run={run} busy={busy} onClose={close} />}
      {dialog?.type === "kick" && <KickDialog person={dialog.person} run={run} busy={busy} onClose={close} />}
      {dialog?.type === "edit" && (
        <EditLobbyDialog
          lobby={lobby}
          maxSlots={lobby.track?.maxMembers ?? event?.teamSizeMax ?? lobby.slots}
          run={run}
          busy={busy}
          onClose={close}
        />
      )}
    </>
  );
}

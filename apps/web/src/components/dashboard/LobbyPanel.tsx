"use client";

import Link from "next/link";
import { Users } from "lucide-react";
import { Panel, TextLink } from "@/components/dashboard/Panel";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getMyLobbies, STATUS_LABEL, type MyLobby } from "@/lib/lobbies";
import { cn } from "@/lib/utils";

function statusLabel(lobby: MyLobby): string {
  if (lobby.me.status === "PENDING") {
    return lobby.me.origin === "INVITE" ? "Kamu diundang" : "Menunggu persetujuan";
  }
  return STATUS_LABEL[lobby.status];
}

function TeamSummary({ lobby }: { lobby: MyLobby }) {
  const roles = new Intl.ListFormat("id-ID", { type: "conjunction" }).format(lobby.openRoles);

  return (
    <div className="flex flex-col items-start gap-4 pt-2">
      <span className="rounded-full bg-brand-50 px-2 py-1 text-xs text-brand-700">
        {statusLabel(lobby)}
      </span>
      <div>
        <p className="text-base font-semibold">{lobby.teamName}</p>
        <p className="mt-1 text-xs text-muted-foreground">{lobby.kegiatan.title}</p>
      </div>
      <div className="flex w-full items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">Anggota tim</span>
        <span className="text-sm font-semibold text-brand-700">
          {lobby.filledSlots} / {lobby.slots} slot terisi
        </span>
      </div>
      <div aria-hidden="true" className="flex w-full gap-1">
        {Array.from({ length: lobby.slots }, (_, slot) => (
          <span
            key={slot}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              slot < lobby.filledSlots ? "bg-brand-700" : "bg-brand-100",
            )}
          />
        ))}
      </div>
      {lobby.openRoles.length > 0 && (
        <p className="text-xs text-muted-foreground">Mencari {roles}</p>
      )}
      <Link
        href={`/cari-tim/${lobby.id}`}
        className={cn(buttonVariants({ variant: "pill-outline" }), "px-6 font-semibold")}
      >
        Lihat lobby
      </Link>
    </div>
  );
}

export function LobbyPanel() {
  const { state, retry } = useAsyncData(getMyLobbies);

  return (
    <Panel title="Lobby Saya">
      {state.status === "loading" && (
        <div role="status" className="animate-pulse space-y-3 motion-reduce:animate-none">
          <span className="sr-only">Memuat lobby…</span>
          <div className="size-11 rounded-lg bg-muted" />
          <div className="h-5 w-1/2 rounded bg-muted" />
          <div className="h-10 rounded bg-muted" />
        </div>
      )}

      {state.status === "error" && (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-sm font-normal text-muted-foreground">Lobby belum bisa dimuat.</p>
          <Button variant="pill-outline" size="lg" className="px-4" onClick={retry}>
            Coba lagi
          </Button>
        </div>
      )}

      {state.status === "success" &&
        (state.data.length > 0 ? (
          <ul className="flex flex-col divide-y divide-brand-100">
            {state.data.map((lobby) => (
              <li key={lobby.id} className="py-4 first:pt-0 last:pb-0">
                <TeamSummary lobby={lobby} />
              </li>
            ))}
          </ul>
        ) : (
          <>
            <span className="flex size-11 items-center justify-center rounded-lg bg-brand-50">
              <Users aria-hidden="true" className="size-5.5 text-primary" />
            </span>
            <div>
              <p className="text-base font-semibold">Belum punya tim</p>
              <p className="mt-1 text-sm font-normal text-muted-foreground">
                Gabung ke lobby yang masih membuka slot untuk lomba pilihanmu.
              </p>
            </div>
            <Link
              href="/cari-tim"
              className={cn(buttonVariants({ variant: "pill" }), "self-start px-6 font-semibold")}
            >
              Cari tim
            </Link>
            <TextLink href="/lomba">Pilih lomba untuk buat lobby</TextLink>
          </>
        ))}
    </Panel>
  );
}

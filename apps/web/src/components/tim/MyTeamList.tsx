"use client";

import Link from "next/link";
import { CircleAlert, Users } from "lucide-react";
import { StateCard } from "@/components/lomba/StateCard";
import { LobbyCard } from "@/components/tim/TeamList";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getMyLobbies, type MyLobby } from "@/lib/lobbies";
import { cn } from "@/lib/utils";

function myStatus({ me }: MyLobby) {
  if (me.status === "PENDING") {
    return me.origin === "INVITE" ? "Kamu diundang" : "Menunggu persetujuan";
  }
  return me.isHost ? "Kamu host" : "Kamu anggota";
}

export function MyTeamList() {
  const { state, retry } = useAsyncData(getMyLobbies);

  return (
    <div className="mx-auto flex max-w-6xl flex-col items-start gap-5">
      <Link href="/cari-tim" className={cn(buttonVariants({ variant: "pill-outline" }), "px-6 font-semibold")}>
        Kembali ke Cari Tim
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight md:text-[40px] md:leading-12">Tim Saya</h1>
        <p className="text-sm font-normal text-muted-foreground">Semua tim yang kamu ikuti atau tunggu.</p>
      </header>

      {state.status === "loading" && (
        <p role="status" className="text-sm text-muted-foreground">
          Memuat tim…
        </p>
      )}
      {state.status === "error" && (
        <StateCard icon={CircleAlert} tone="error" title="Daftar tim gagal dimuat" description="Coba lagi beberapa saat lagi.">
          <Button variant="pill-outline" className="px-6" onClick={retry}>
            Coba lagi
          </Button>
        </StateCard>
      )}
      {state.status === "success" &&
        (state.data.length === 0 ? (
          <StateCard icon={Users} title="Belum punya tim" description="Gabung ke lobby terbuka atau buat lobby sendiri." />
        ) : (
          <ul className="flex w-full flex-col gap-3.5">
            {state.data.map((lobby) => (
              <li key={lobby.id}>
                <LobbyCard lobby={lobby} note={myStatus(lobby)} />
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}

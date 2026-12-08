"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CircleAlert } from "lucide-react";
import { PageBackdrop } from "@/components/lomba/PageBackdrop";
import { StateCard } from "@/components/lomba/StateCard";
import { HostLobby } from "@/components/tim/HostLobby";
import { MemberLobby } from "@/components/tim/MemberLobby";
import { Button, buttonVariants } from "@/components/ui/button";
import { ApiError, getLobby, lobbyAction, type LobbyDetail } from "@/lib/lobbies";
import { cn } from "@/lib/utils";

// Detail lobby diperbarui tiap beberapa detik.
const POLL_MS = 5000;

export type RunAction = (action: string, body?: unknown) => Promise<boolean>;

export interface LobbyViewProps {
  lobby: LobbyDetail;
  run: RunAction;
  busy: boolean;
}

export function LobbyView({ id }: { id: string }) {
  const [lobby, setLobby] = useState<LobbyDetail | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      getLobby(id).then(
        (data) => {
          setLobby(data);
          setLoadError(null);
        },
        (error: Error) => setLoadError(error),
      ),
    [id],
  );

  useEffect(() => {
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const run: RunAction = async (action, body) => {
    setBusy(true);
    setActionError(null);
    try {
      setLobby(await lobbyAction(id, action, body));
      return true;
    } catch (error) {
      setActionError((error as Error).message);
      void load();
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (!lobby) {
    if (!loadError) {
      return (
        <div role="status" className="mx-auto h-72 max-w-6xl animate-pulse rounded-2xl bg-muted motion-reduce:animate-none">
          <span className="sr-only">Memuat lobby…</span>
        </div>
      );
    }
    const missing = loadError instanceof ApiError && loadError.status === 404;
    return (
      <div className="mx-auto max-w-6xl">
        <StateCard
          icon={CircleAlert}
          tone="error"
          title={missing ? "Lobby tidak ditemukan" : "Lobby gagal dimuat"}
          description={loadError.message}
        >
          <div className="flex flex-wrap gap-2">
            {!missing && (
              <Button variant="pill" className="px-6" onClick={() => void load()}>
                Coba lagi
              </Button>
            )}
            <Link href="/cari-tim" className={cn(buttonVariants({ variant: "pill-outline" }), "px-6")}>
              Kembali ke daftar lobby
            </Link>
          </div>
        </StateCard>
      </div>
    );
  }

  const hostView = lobby.me?.isHost === true && lobby.status !== "DISBANDED";
  const View = hostView ? HostLobby : MemberLobby;

  return (
    <div className="relative isolate">
      {!hostView && <PageBackdrop />}
      <div className="mx-auto flex max-w-6xl flex-col gap-5">
        {actionError && (
          <p role="alert" className="rounded-lg border border-brand-200 bg-red-50 px-4 py-3 text-sm text-destructive">
            {actionError}
          </p>
        )}
        <View lobby={lobby} run={run} busy={busy} />
      </div>
    </div>
  );
}

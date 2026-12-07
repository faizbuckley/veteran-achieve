import { Suspense } from "react";
import type { Metadata } from "next";
import { LobbyView } from "@/components/tim/LobbyView";

export const metadata: Metadata = {
  title: "Lobby — Veteran Achieve",
};

export default function LobbyPage({ params }: PageProps<"/cari-tim/[id]">) {
  return (
    <Suspense fallback={null}>
      {params.then(({ id }) => (
        <LobbyView key={id} id={id} />
      ))}
    </Suspense>
  );
}

import type { Metadata } from "next";
import { CreateLobbyForm } from "@/components/tim/CreateLobbyForm";

export const metadata: Metadata = {
  title: "Buat Lobby — Veteran Achieve",
};

export default function BuatLobbyPage() {
  return <CreateLobbyForm />;
}

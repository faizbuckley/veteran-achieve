import type { Metadata } from "next";
import { CompetitionList } from "@/components/lomba/CompetitionList";

export const metadata: Metadata = {
  title: "Daftar Lomba — Veteran Achieve",
};

export default function LombaPage() {
  return <CompetitionList />;
}

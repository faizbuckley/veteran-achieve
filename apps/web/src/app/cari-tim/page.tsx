import type { Metadata } from "next";
import { TeamList } from "@/components/tim/TeamList";

export const metadata: Metadata = {
  title: "Cari Tim — Veteran Achieve",
};

export default function CariTimPage() {
  return <TeamList />;
}

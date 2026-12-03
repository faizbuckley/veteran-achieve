import type { Metadata } from "next";
import { MyTeamList } from "@/components/tim/MyTeamList";

export const metadata: Metadata = {
  title: "Tim Saya — Veteran Achieve",
};

export default function TimSayaPage() {
  return <MyTeamList />;
}

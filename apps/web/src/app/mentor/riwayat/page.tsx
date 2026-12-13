import type { Metadata } from "next";
import { HistoryView } from "@/components/mentor-portal/HistoryView";

export const metadata: Metadata = {
  title: "Riwayat Sesi — Veteran Achieve",
};

export default function MentorHistoryPage() {
  return <HistoryView />;
}

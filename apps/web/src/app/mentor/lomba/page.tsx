import type { Metadata } from "next";
import { CompetitionsView } from "@/components/mentor-portal/CompetitionsView";

export const metadata: Metadata = {
  title: "Lomba yang Dibimbing — Veteran Achieve",
};

export default function MentorCompetitionsPage() {
  return <CompetitionsView />;
}

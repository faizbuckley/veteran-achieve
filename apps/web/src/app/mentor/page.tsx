import type { Metadata } from "next";
import { MentorDashboardView } from "@/components/mentor-dashboard/MentorDashboardView";

export const metadata: Metadata = {
  title: "Dashboard Mentor — Veteran Achieve",
};

export default function MentorDashboardPage() {
  return <MentorDashboardView />;
}

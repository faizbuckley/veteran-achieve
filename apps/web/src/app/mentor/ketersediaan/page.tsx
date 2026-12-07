import type { Metadata } from "next";
import { MentorAvailabilityView } from "@/components/mentor-dashboard/MentorAvailabilityView";

export const metadata: Metadata = {
  title: "Ketersediaan Mentor — Veteran Achieve",
};

export default function MentorAvailabilityPage() {
  return <MentorAvailabilityView />;
}

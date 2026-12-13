import type { Metadata } from "next";
import { RequestsView } from "@/components/mentor-portal/RequestsView";

export const metadata: Metadata = {
  title: "Permintaan Sesi — Veteran Achieve",
};

export default function MentorRequestsPage() {
  return <RequestsView />;
}

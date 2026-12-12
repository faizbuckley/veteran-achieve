import type { Metadata } from "next";
import { CompleteProfileView } from "@/components/mentor-portal/CompleteProfileView";

export const metadata: Metadata = {
  title: "Lengkapi Profil Mentor — Veteran Achieve",
};

export default function MentorCompleteProfilePage() {
  return <CompleteProfileView />;
}

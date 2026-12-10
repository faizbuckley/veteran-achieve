import type { Metadata } from "next";
import { ProfileEditView } from "@/components/mentor-portal/ProfileEditView";

export const metadata: Metadata = {
  title: "Edit Profil Mentor — Veteran Achieve",
};

export default function MentorProfilePage() {
  return <ProfileEditView />;
}

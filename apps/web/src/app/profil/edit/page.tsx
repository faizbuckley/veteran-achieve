import type { Metadata } from "next";
import { ProfileEditView } from "@/components/profile/ProfileEditView";

export const metadata: Metadata = {
  title: "Edit Profil — Veteran Achieve",
};

export default function EditProfilPage() {
  return <ProfileEditView />;
}

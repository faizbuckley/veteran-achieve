import type { Metadata } from "next";
import { ProfileView } from "@/components/profile/ProfileView";

export const metadata: Metadata = {
  title: "Profil Saya — Veteran Achieve",
};

export default function ProfilPage() {
  return <ProfileView />;
}

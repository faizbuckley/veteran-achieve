import { Suspense } from "react";
import type { Metadata } from "next";
import { PublicProfileView } from "@/components/profile/PublicProfileView";
import { ProfileSkeleton } from "@/components/profile/ProfileStates";

export const metadata: Metadata = {
  title: "Profil — Veteran Achieve",
};

export default function ProfilPenggunaPage({ params }: PageProps<"/profil/[id]">) {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      {params.then(({ id }) => (
        <PublicProfileView key={id} id={id} />
      ))}
    </Suspense>
  );
}

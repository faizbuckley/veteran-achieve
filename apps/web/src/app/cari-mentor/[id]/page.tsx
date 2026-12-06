import type { Metadata } from "next";
import { Suspense } from "react";
import { MentorDetailView } from "@/components/mentor/MentorDetailView";

export const metadata: Metadata = {
  title: "Profil Mentor — Veteran Achieve",
};

export default function DetailMentorPage({ params }: PageProps<"/cari-mentor/[id]">) {
  return (
    <Suspense fallback={null}>
      {params.then(({ id }) => (
        <MentorDetailView key={id} id={id} />
      ))}
    </Suspense>
  );
}

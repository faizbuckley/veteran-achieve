import type { Metadata } from "next";
import { Suspense } from "react";
import { MentorDirectoryView } from "@/components/mentor/MentorDirectoryView";

export const metadata: Metadata = {
  title: "Cari Mentor — Veteran Achieve",
};

export default function CariMentorPage() {
  // MentorDirectoryView membaca ?tim= lewat useSearchParams(), jadi wajib di dalam Suspense.
  return (
    <Suspense fallback={null}>
      <MentorDirectoryView />
    </Suspense>
  );
}

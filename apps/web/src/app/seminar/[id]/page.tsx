import { Suspense } from "react";
import type { Metadata } from "next";
import { SeminarDetailSkeleton, SeminarDetailView } from "@/components/seminar/SeminarDetailView";

export const metadata: Metadata = {
  title: "Detail Seminar — Veteran Achieve",
};

export default function DetailSeminarPage({ params }: PageProps<"/seminar/[id]">) {
  return (
    <Suspense fallback={<SeminarDetailSkeleton />}>
      {params.then(({ id }) => (
        <SeminarDetailView key={id} id={id} />
      ))}
    </Suspense>
  );
}

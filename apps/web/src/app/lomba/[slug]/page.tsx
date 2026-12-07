import { Suspense } from "react";
import type { Metadata } from "next";
import {
  CompetitionDetailSkeleton,
  CompetitionDetailView,
} from "@/components/lomba/CompetitionDetailView";

export const metadata: Metadata = {
  title: "Detail Lomba — Veteran Achieve",
};

export default function DetailLombaPage({ params }: PageProps<"/lomba/[slug]">) {
  return (
    <Suspense fallback={<CompetitionDetailSkeleton />}>
      {params.then(({ slug }) => (
        <CompetitionDetailView key={slug} slug={slug} />
      ))}
    </Suspense>
  );
}

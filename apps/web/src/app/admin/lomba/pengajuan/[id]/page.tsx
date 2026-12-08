import { Suspense } from "react";
import { SubmissionReview } from "@/components/admin/SubmissionReview";
import { LoadingState } from "@/components/admin/parts";

export default function AdminLombaSubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<LoadingState />}>
      {params.then(({ id }) => (
        <SubmissionReview key={id} id={id} />
      ))}
    </Suspense>
  );
}

import { Suspense } from "react";
import { MentorApplicationReview } from "@/components/admin/MentorApplicationReview";
import { LoadingState } from "@/components/admin/parts";

export default function AdminMentorApplicationPage({ params }: PageProps<"/admin/pengajuan-mentor/[id]">) {
  return (
    <Suspense fallback={<LoadingState />}>
      {params.then(({ id }) => (
        <MentorApplicationReview key={id} id={id} />
      ))}
    </Suspense>
  );
}

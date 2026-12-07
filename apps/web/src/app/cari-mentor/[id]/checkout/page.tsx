import type { Metadata } from "next";
import { Suspense } from "react";
import { MentorCheckoutView } from "@/components/mentor/MentorCheckoutView";

export const metadata: Metadata = {
  title: "Checkout Sesi Mentoring — Veteran Achieve",
};

export default function CheckoutMentorPage({ params }: PageProps<"/cari-mentor/[id]/checkout">) {
  return (
    <Suspense fallback={null}>
      {params.then(({ id }) => (
        <MentorCheckoutView key={id} id={id} />
      ))}
    </Suspense>
  );
}

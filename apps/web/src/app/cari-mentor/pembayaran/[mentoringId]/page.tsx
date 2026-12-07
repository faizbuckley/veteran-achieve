import type { Metadata } from "next";
import { Suspense } from "react";
import { MentoringPaymentView } from "@/components/mentor/MentoringPaymentView";

export const metadata: Metadata = {
  title: "Status Pembayaran Sesi Mentoring — Veteran Achieve",
};

export default function PembayaranMentoringPage({ params }: PageProps<"/cari-mentor/pembayaran/[mentoringId]">) {
  return (
    <Suspense fallback={null}>
      {params.then(({ mentoringId }) => (
        <MentoringPaymentView key={mentoringId} id={mentoringId} />
      ))}
    </Suspense>
  );
}

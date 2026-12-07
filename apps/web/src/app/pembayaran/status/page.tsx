import type { Metadata } from "next";
import { Suspense } from "react";
import { MembershipBackdrop } from "@/components/membership/MembershipBackdrop";
import { PaymentStatusView } from "@/components/membership/PaymentViews";
import { AppLayout } from "@/layouts/AppLayout";

export const metadata: Metadata = {
  title: "Status Pembayaran — Veteran Achieve",
};

export default function StatusPembayaranPage() {
  // PaymentStatusView membaca ?order= lewat useSearchParams(), jadi wajib di dalam Suspense.
  return (
    <AppLayout backdrop={<MembershipBackdrop />}>
      <Suspense fallback={null}>
        <PaymentStatusView />
      </Suspense>
    </AppLayout>
  );
}

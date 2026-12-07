import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutView } from "@/components/membership/CheckoutView";
import { MembershipBackdrop } from "@/components/membership/MembershipBackdrop";
import { AppLayout } from "@/layouts/AppLayout";

export const metadata: Metadata = {
  title: "Checkout Paket — Veteran Achieve",
};

export default function CheckoutPage() {
  // CheckoutView membaca ?paket= lewat useSearchParams(), jadi wajib di dalam Suspense.
  return (
    <AppLayout backdrop={<MembershipBackdrop />}>
      <Suspense fallback={null}>
        <CheckoutView />
      </Suspense>
    </AppLayout>
  );
}

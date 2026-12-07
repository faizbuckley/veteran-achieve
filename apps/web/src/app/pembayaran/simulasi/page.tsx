import type { Metadata } from "next";
import { Suspense } from "react";
import { MembershipBackdrop } from "@/components/membership/MembershipBackdrop";
import { PaymentSimulationView } from "@/components/membership/PaymentViews";
import { AppLayout } from "@/layouts/AppLayout";

export const metadata: Metadata = {
  title: "Simulasi Pembayaran — Veteran Achieve",
};

export default function SimulasiPembayaranPage() {
  // PaymentSimulationView membaca ?order= lewat useSearchParams(), jadi wajib di dalam Suspense.
  return (
    <AppLayout backdrop={<MembershipBackdrop />}>
      <Suspense fallback={null}>
        <PaymentSimulationView />
      </Suspense>
    </AppLayout>
  );
}

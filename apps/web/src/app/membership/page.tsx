import type { Metadata } from "next";
import { MembershipView } from "@/components/membership/MembershipView";
import { MembershipBackdrop } from "@/components/membership/MembershipBackdrop";
import { AppLayout } from "@/layouts/AppLayout";

export const metadata: Metadata = {
  title: "Paket & Membership — Veteran Achieve",
};

export default function MembershipPage() {
  return (
    <AppLayout backdrop={<MembershipBackdrop />}>
      <MembershipView />
    </AppLayout>
  );
}

import { Suspense } from "react";
import { MembershipBackdrop } from "@/components/membership/MembershipBackdrop";
import { AppLayout } from "@/layouts/AppLayout";

export default function CariMentorLayout({ children }: LayoutProps<"/cari-mentor">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AppLayout backdrop={<MembershipBackdrop />}>{children}</AppLayout>
    </Suspense>
  );
}

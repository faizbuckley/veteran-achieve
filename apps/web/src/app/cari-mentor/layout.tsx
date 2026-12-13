import { Suspense } from "react";
import { StudentOnly } from "@/components/StudentOnly";
import { MembershipBackdrop } from "@/components/membership/MembershipBackdrop";
import { AppLayout } from "@/layouts/AppLayout";

export default function CariMentorLayout({ children }: LayoutProps<"/cari-mentor">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <StudentOnly>
        <AppLayout backdrop={<MembershipBackdrop />}>{children}</AppLayout>
      </StudentOnly>
    </Suspense>
  );
}

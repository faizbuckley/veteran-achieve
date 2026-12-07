import { Suspense } from "react";
import { MembershipBackdrop } from "@/components/membership/MembershipBackdrop";
import { AppLayout } from "@/layouts/AppLayout";

export default function MentoringLayout({ children }: LayoutProps<"/mentoring">) {
  // AppLayout memakai usePathname(), dan halaman membaca ?id= lewat useSearchParams(): wajib di dalam Suspense.
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AppLayout backdrop={<MembershipBackdrop />}>{children}</AppLayout>
    </Suspense>
  );
}

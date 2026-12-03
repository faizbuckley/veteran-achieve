import { Suspense } from "react";
import { AppLayout } from "@/layouts/AppLayout";

export default function LombaLayout({ children }: LayoutProps<"/lomba">) {
  // AppLayout memakai usePathname(); di route dinamis (/lomba/[slug]) wajib di dalam Suspense.
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AppLayout>{children}</AppLayout>
    </Suspense>
  );
}

import { Suspense } from "react";
import { AppLayout } from "@/layouts/AppLayout";

export default function CariTimLayout({ children }: LayoutProps<"/cari-tim">) {
  // AppLayout memakai usePathname(); di route dinamis (/cari-tim/[id]) wajib di dalam Suspense.
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AppLayout>{children}</AppLayout>
    </Suspense>
  );
}

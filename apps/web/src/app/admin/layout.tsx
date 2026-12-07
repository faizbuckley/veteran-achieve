import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: "Panel Admin — Veteran Achieve",
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  // AdminShell memakai usePathname() dan useSearchParams() di halaman: wajib di dalam Suspense.
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

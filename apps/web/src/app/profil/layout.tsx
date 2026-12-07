import { Suspense } from "react";
import { Toaster } from "@/components/profile/Toast";
import { AppLayout } from "@/layouts/AppLayout";

export default function ProfilLayout({ children }: LayoutProps<"/profil">) {
  // AppLayout memakai usePathname(); di route dinamis (/profil/[id]) wajib di dalam Suspense.
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AppLayout>
        {children}
        <Toaster />
      </AppLayout>
    </Suspense>
  );
}

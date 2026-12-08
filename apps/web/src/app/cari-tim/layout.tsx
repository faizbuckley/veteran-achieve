import { Suspense } from "react";
import { AppLayout } from "@/layouts/AppLayout";

export default function CariTimLayout({ children }: LayoutProps<"/cari-tim">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AppLayout>{children}</AppLayout>
    </Suspense>
  );
}

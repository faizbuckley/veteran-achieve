import { Suspense } from "react";
import { AppLayout } from "@/layouts/AppLayout";

export default function LombaLayout({ children }: LayoutProps<"/lomba">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AppLayout>{children}</AppLayout>
    </Suspense>
  );
}

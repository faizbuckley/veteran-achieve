import { Suspense } from "react";
import { AppLayout } from "@/layouts/AppLayout";

export default function SeminarLayout({ children }: LayoutProps<"/seminar">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AppLayout>{children}</AppLayout>
    </Suspense>
  );
}

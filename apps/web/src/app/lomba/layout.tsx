import { Suspense } from "react";
import { StudentOnly } from "@/components/StudentOnly";
import { AppLayout } from "@/layouts/AppLayout";

export default function LombaLayout({ children }: LayoutProps<"/lomba">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <StudentOnly>
        <AppLayout>{children}</AppLayout>
      </StudentOnly>
    </Suspense>
  );
}

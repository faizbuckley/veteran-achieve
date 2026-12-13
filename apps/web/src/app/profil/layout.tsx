"use client";

import { Suspense, type ReactNode } from "react";
import { useSelectedLayoutSegment } from "next/navigation";
import { MembershipBackdrop } from "@/components/membership/MembershipBackdrop";
import { Toaster } from "@/components/profile/Toast";
import { AppLayout } from "@/layouts/AppLayout";

export default function ProfilLayout({ children }: LayoutProps<"/profil">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <ProfilFrame>{children}</ProfilFrame>
    </Suspense>
  );
}

function ProfilFrame({ children }: { children: ReactNode }) {
  // Hanya Edit profil yang memakai dekorasi bawah; footer ikut transparan di atasnya.
  const editing = useSelectedLayoutSegment() === "edit";
  return (
    <AppLayout backdrop={editing ? <MembershipBackdrop /> : undefined}>
      {children}
      <Toaster />
    </AppLayout>
  );
}

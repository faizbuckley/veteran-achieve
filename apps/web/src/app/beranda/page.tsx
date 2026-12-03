import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { AppLayout } from "@/layouts/AppLayout";

export const metadata: Metadata = {
  title: "Beranda — Veteran Achieve",
};

export default function BerandaPage() {
  return (
    <AppLayout>
      <DashboardView />
    </AppLayout>
  );
}

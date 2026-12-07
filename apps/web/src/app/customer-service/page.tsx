import type { Metadata } from "next";
import { ReportsView } from "@/components/customer-service/ReportsView";
import { AppLayout } from "@/layouts/AppLayout";

export const metadata: Metadata = {
  title: "Customer Service — Veteran Achieve",
};

export default function ReportsViewPage() {
  return (
    <AppLayout>
      <ReportsView />
    </AppLayout>
  );
}

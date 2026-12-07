import type { Metadata } from "next";
import { NotificationList } from "@/components/notifikasi/NotificationList";
import { AppLayout } from "@/layouts/AppLayout";

export const metadata: Metadata = {
  title: "Notifikasi — Veteran Achieve",
};

export default function NotificationListPage() {
  return (
    <AppLayout>
      <NotificationList />
    </AppLayout>
  );
}

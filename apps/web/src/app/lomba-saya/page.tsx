import type { Metadata } from "next";
import { MyCompetitionsView } from "@/components/lomba-saya/MyCompetitionsView";
import { AppLayout } from "@/layouts/AppLayout";

export const metadata: Metadata = {
  title: "Lomba Saya — Veteran Achieve",
};

export default function LombaSayaPage() {
  return (
    <AppLayout>
      <MyCompetitionsView />
    </AppLayout>
  );
}

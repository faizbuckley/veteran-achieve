import type { Metadata } from "next";
import { Suspense } from "react";
import { JadwalSesiView } from "@/components/mentoring/JadwalSesiView";

export const metadata: Metadata = {
  title: "Jadwal Sesi — Veteran Achieve",
};

export default function JadwalSesiPage() {
  return (
    <Suspense fallback={null}>
      <JadwalSesiView />
    </Suspense>
  );
}

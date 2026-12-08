"use client";

import { EmptyState, PageHeader } from "./parts";


export function SupportReportsView() {
  return (
    <>
      <PageHeader
        title="Laporan Bantuan"
        description="Tinjau laporan fitur, mentor, dan bug. Perbarui status agar pelapor tahu progresnya."
      />
      <EmptyState title="Belum ada laporan" description="Laporan dari tombol Customer Service akan muncul di sini." />
    </>
  );
}

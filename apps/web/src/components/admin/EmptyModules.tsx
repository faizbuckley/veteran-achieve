"use client";

import { EmptyState, PageHeader } from "./parts";

// Halaman yang belum punya sumber data di backend. Kerangka mengikuti Figma; isinya sengaja kosong
// sampai alurnya dibangun (kiriman CS dari mahasiswa). Pengajuan Lomba sudah punya halamannya sendiri.

/** Figma: "Admin / Desktop · Laporan Customer Service" (664:17949). */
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

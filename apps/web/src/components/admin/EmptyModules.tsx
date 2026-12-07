"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { EmptyState, FOCUS_RING, FilterBar, FilterChip, PageHeader } from "./parts";

// Halaman yang belum punya sumber data di backend. Kerangka mengikuti Figma; isinya sengaja kosong
// sampai alurnya dibangun (form penyelenggara untuk Pengajuan Lomba, kiriman CS dari mahasiswa).

/** Figma: "Admin / Desktop · Pengajuan Lomba" (962:28719). */
export function LombaSubmissionsView() {
  const [tab, setTab] = useState<"MENUNGGU" | "RIWAYAT">("MENUNGGU");
  return (
    <>
      <PageHeader title="Pengajuan Lomba" description="Tinjau pengajuan lomba dari penyelenggara yang sudah mengonfirmasi email." />
      <Link
        href="/admin/lomba"
        className={cn("self-start rounded-full px-3 py-1.5 text-sm font-semibold text-[#9b1b3d] hover:bg-[#fdf0f3]", FOCUS_RING)}
      >
        Kelola lomba
      </Link>
      <FilterBar>
        <FilterChip selected={tab === "MENUNGGU"} onClick={() => setTab("MENUNGGU")}>
          Menunggu
        </FilterChip>
        <FilterChip selected={tab === "RIWAYAT"} onClick={() => setTab("RIWAYAT")}>
          Riwayat
        </FilterChip>
      </FilterBar>
      <EmptyState
        title={tab === "MENUNGGU" ? "Belum ada pengajuan" : "Belum ada riwayat pengajuan"}
        description="Pengajuan dari penyelenggara akan muncul di sini."
      />
    </>
  );
}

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

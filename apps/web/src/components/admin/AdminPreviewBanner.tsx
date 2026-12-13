"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { isAdmin } from "@/lib/admin";

export function AdminPreviewBanner() {
  const { user } = useAuth();
  if (!isAdmin(user)) return null;
  return (
    <>
      {/* Ruang kosong setinggi banner supaya judul halaman tidak tertutup. */}
      <div aria-hidden="true" className="h-10 shrink-0 md:h-12" />
      <div className="pointer-events-none fixed inset-x-0 top-3 z-30 flex justify-center px-16 md:px-4">
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl bg-[#7a1530] py-1.5 pr-1.5 pl-4 text-white shadow-[0_8px_12px_rgba(77,13,26,0.25)]">
          <p className="text-sm font-semibold">Mode pratinjau sebagai mahasiswa</p>
          <Link
            href="/admin"
            className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-[#7a1530] outline-none hover:bg-[#fdf0f3] focus-visible:ring-3 focus-visible:ring-white/60"
          >
            Kembali ke panel admin
          </Link>
        </div>
      </div>
    </>
  );
}

import { Suspense, type ReactNode } from "react";
import CompactFooter from "@/components/CompactFooter";
import { Navbar } from "@/components/ui/navbar";

// Halaman publik pengajuan lomba (FR-78). Tanpa login; memakai shell yang sama dengan Daftar Mentor.
// Navbar memakai usePathname, jadi dibungkus Suspense agar route dinamis (token) tetap bisa dirender.
export default function SubmitLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate flex min-h-screen flex-col bg-[linear-gradient(180deg,#ffffff_0%,#fef3f2_45%,#fce4e7_80%,#f9d4df_100%)] font-normal text-[#1c1316] selection:bg-[#f5b8c6]">
      <Suspense fallback={null}>
        <Navbar />
      </Suspense>
      {/* Navbar melayang (fixed), jadi jarak atasnya = tinggi navbar + jeda Figma. */}
      <main className="mx-auto w-full max-w-[860px] flex-1 px-5 pt-27 pb-12 md:px-8 md:pt-31 md:pb-24">{children}</main>
      <Suspense fallback={null}>
        <CompactFooter />
      </Suspense>
    </div>
  );
}

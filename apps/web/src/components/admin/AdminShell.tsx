"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { MembershipBackdrop } from "@/components/membership/MembershipBackdrop";
import { Toaster } from "@/components/profile/Toast";
import { AdminSidebar } from "@/components/ui/admin-sidebar";
import { CustomerServiceButton } from "@/components/ui/customer-service-button";
import { useAuth } from "@/context/AuthContext";
import { isAdmin } from "@/lib/admin";

// Sidebar terbuka secara default di desktop, seperti Figma. Disimpan di luar komponen
// supaya pilihan buka/tutup bertahan saat pindah halaman admin.
let sidebarOpen = true;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const setSidebarOpen = (open: boolean) => {
  sidebarOpen = open;
  listeners.forEach((l) => l());
};

/** Bingkai semua halaman /admin: cek sesi dan peran ADMIN, sidebar admin, latar, dan toast. */
export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute>
      <AdminGate>{children}</AdminGate>
    </ProtectedRoute>
  );
}

function AdminGate({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const open = useSyncExternalStore(subscribe, () => sidebarOpen, () => true);
  const pathname = usePathname();

  // Di mobile sidebar menutupi halaman, jadi ditutup tiap pindah halaman.
  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches) setSidebarOpen(false);
  }, [pathname]);

  if (!isAdmin(user)) return <Forbidden />;

  return (
    <div className="relative flex min-h-screen items-start bg-[#fbf7f7] text-[#1c1316]">
      <button
        type="button"
        onClick={() => setSidebarOpen(!open)}
        aria-label={open ? "Tutup menu admin" : "Buka menu admin"}
        className="fixed top-4 left-4 z-40 flex size-11 items-center justify-center rounded-full border border-white/70 bg-white/80 text-[#7a1530] shadow-[0_8px_24px_rgba(153,27,34,0.12)] backdrop-blur-xl md:hidden"
      >
        <span className="flex flex-col gap-1.5">
          <span className="block h-0.5 w-4 rounded-full bg-current" />
          <span className="block h-0.5 w-4 rounded-full bg-current" />
          <span className="block h-0.5 w-4 rounded-full bg-current" />
        </span>
      </button>
      {open && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/25 backdrop-blur-[2px] md:hidden"
        />
      )}

      <AdminSidebar open={open} onToggle={() => setSidebarOpen(!open)} onClose={() => setSidebarOpen(false)} />

      <div className="relative isolate flex min-h-screen min-w-0 flex-1 flex-col">
        <MembershipBackdrop />
        <main className="relative isolate flex min-w-0 flex-1 flex-col gap-5 px-6 pt-18 pb-28 md:pt-6 lg:px-7">
          {children}
        </main>
      </div>

      <CustomerServiceButton />
      <Toaster />
    </div>
  );
}

function Forbidden() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#fbf7f7] px-4">
      <section className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-[#eadfe2] bg-white p-8 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-[#fdf0f3] text-[#9b1b3d]">
          <ShieldAlert aria-hidden="true" className="size-6" strokeWidth={1.8} />
        </span>
        <h1 className="font-display text-2xl font-bold text-[#1c1316]">Khusus admin</h1>
        <p className="text-sm text-[#5c4b50]">
          Akun kamu tidak punya akses ke Panel Admin. Hubungi admin lain bila kamu seharusnya punya akses.
        </p>
        <Link
          href="/beranda"
          className="inline-flex h-11 items-center rounded-full bg-[#9b1b3d] px-6 text-sm font-semibold text-white hover:bg-[#7a1530]"
        >
          Kembali ke Beranda
        </Link>
      </section>
    </div>
  );
}

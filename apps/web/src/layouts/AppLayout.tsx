"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AdminPreviewBanner } from "@/components/admin/AdminPreviewBanner";
import { BookmarkHost } from "@/components/bookmark/BookmarkHost";
import { CustomerServiceButton } from "@/components/ui/customer-service-button";
import { Sidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

// Disimpan di luar komponen: tiap route memasang AppLayout sendiri, jadi useState akan
// kembali tertutup setiap pindah halaman.
let isSidebarOpen = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setSidebarOpen(open: boolean) {
  isSidebarOpen = open;
  listeners.forEach((listener) => listener());
}

const toggleSidebar = () => setSidebarOpen(!isSidebarOpen);

interface AppLayoutProps {
  children: ReactNode;
  /** Latar khusus halaman yang membentang sampai footer; footer jadi transparan. */
  backdrop?: ReactNode;
}

export function AppLayout({ children, backdrop }: AppLayoutProps) {
  const sidebarOpen = useSyncExternalStore(
    subscribe,
    () => isSidebarOpen,
    () => false,
  );
  const pathname = usePathname();

  // Di mobile sidebar menutupi halaman, jadi tetap ditutup saat pindah. Di desktop dibiarkan.
  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches) {
      setSidebarOpen(false);
    }
  }, [pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSidebarOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sidebarOpen]);

  return (
    <ProtectedRoute>
      <div className="relative flex min-h-screen items-start bg-[#FAF8F8] text-slate-900">
        {/* Mobile (< md): Tombol Burger Melayang Lingkaran Liquid Glass di Kiri Atas */}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-expanded={sidebarOpen}
          aria-controls="app-sidebar"
          aria-label={sidebarOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          title={sidebarOpen ? "Tutup menu" : "Buka menu"}
          className="fixed top-4 left-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-white/70 bg-white/65 text-slate-800 shadow-[0_8px_24px_rgba(153,27,34,0.12),inset_0_1px_1px_rgba(255,255,255,0.9)] backdrop-blur-xl transition duration-200 hover:scale-105 hover:border-rose-200/90 hover:bg-white/80 hover:text-[#991B22] active:scale-95 md:hidden"
        >
          <span className="flex flex-col items-center justify-center gap-1.5">
            <span
              className={`block h-0.5 w-4 rounded-full bg-current transition-all duration-200 ${
                sidebarOpen ? "translate-y-2 rotate-45" : ""
              }`}
            />
            <span
              className={`block h-0.5 w-4 rounded-full bg-current transition-all duration-200 ${
                sidebarOpen ? "opacity-0" : "opacity-100"
              }`}
            />
            <span
              className={`block h-0.5 w-4 rounded-full bg-current transition-all duration-200 ${
                sidebarOpen ? "-translate-y-2 -rotate-45" : ""
              }`}
            />
          </span>
        </button>

        {/* Backdrop Gelap Transparan (Mobile selalu saat terbuka; Desktop hanya saat mode expanded) */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-slate-950/25 backdrop-blur-[2px] transition-opacity md:hidden"
          />
        )}

        {/* Sidebar: Icon Rail di Desktop saat tertutup, Drawer penuh saat dibuka */}
        <Sidebar
          open={sidebarOpen}
          onToggle={toggleSidebar}
          onClose={() => setSidebarOpen(false)}
        />

        {/* Area Konten Utama */}
        <div className="relative isolate flex min-h-screen min-w-0 flex-1 flex-col">
          {backdrop}
          <AdminPreviewBanner />
          <main className="min-w-0 flex-1 px-6 pt-18 pb-5 md:pt-5 lg:px-8">
            {children}
          </main>

          <footer
            className={cn(
              "mt-10 px-6 py-4 text-xs lg:px-8",
              backdrop
                ? "text-[#5c4b50]"
                : "border-t border-slate-200/80 bg-white text-slate-500",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-[#991B22]">Veteran Achieve</p>
                <p className={cn("text-[11px]", backdrop ? "text-[#5c4b50]" : "text-slate-400")}>
                  UPN “Veteran” Jakarta
                </p>
              </div>
              <div className="flex items-center gap-5 text-[11px]">
                <span>Daftar Lomba</span>
                <span>Seminar</span>
                <span>Bookmark</span>
              </div>
              <p className={cn("text-[11px]", backdrop ? "text-[#5c4b50]" : "text-slate-400")}>
                © 2026 Veteran Achieve
              </p>
            </div>
          </footer>
        </div>

        <CustomerServiceButton />
        <BookmarkHost />
      </div>
    </ProtectedRoute>
  );
}
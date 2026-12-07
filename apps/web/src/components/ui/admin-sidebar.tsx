"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import {
  Check,
  CircleAlert,
  Clock,
  FileText,
  Flag,
  GraduationCap,
  PanelLeftClose,
  PanelLeftOpen,
  Trophy,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { LogoutModal } from "@/components/ui/logout-alert";
import {
  AccountCard,
  FOCUS,
  Logo,
  NavList,
  PANEL,
  type AccountInfo,
  type NavItem,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

// Figma: komponen "Sidebar Admin" (instance 621:36077 di 17. Panel Admin). Terbuka 224px, tertutup 72px.

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: "Ringkasan", href: "/admin", icon: Flag, exact: true },
  { label: "Pengajuan Mentor", href: "/admin/pengajuan-mentor", icon: FileText },
  { label: "Mentor & Tier", href: "/admin/mentor", icon: GraduationCap },
  { label: "Pengguna & Akses", href: "/admin/pengguna", icon: Users },
  { label: "Kelola Lomba", href: "/admin/lomba", icon: Trophy },
  { label: "Verifikasi Hasil", href: "/admin/verifikasi-hasil", icon: Check },
  { label: "Laporan Bantuan", href: "/admin/laporan-bantuan", icon: CircleAlert },
  { label: "Transaksi", href: "/admin/transaksi", icon: Clock },
  { label: "Rekap Honor", href: "/admin/rekap-honor", icon: Wallet },
];

export interface AdminSidebarProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}

export function AdminSidebar({ open, onToggle, onClose }: AdminSidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isActive = (item: Pick<NavItem, "href" | "exact">) =>
    pathname === item.href || (!item.exact && !!pathname?.startsWith(`${item.href}/`));
  const onProfile = isActive({ href: "/profil" });

  const account: AccountInfo = {
    name: user?.name || "Admin",
    subtitle: user?.email ? `Admin · ${user.email}` : "Admin",
    avatarUrl: user?.avatarUrl ?? null,
  };

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
      setShowLogoutModal(false);
    }
  };
  const askLogout = () => setShowLogoutModal(true);

  return (
    <>
      {/* DESKTOP */}
      <aside
        id="admin-sidebar"
        aria-label="Navigasi admin"
        className={cn(
          PANEL,
          "sticky top-0 z-30 hidden shrink-0 transition-[width] duration-200 md:flex",
          open ? "w-56 px-4" : "w-18 items-center px-4",
        )}
      >
        <div className={cn("flex min-h-0 w-full flex-1 flex-col gap-8", !open && "items-center")}>
          <Logo collapsed={!open} />
          <NavList items={ADMIN_NAV_ITEMS} isActive={isActive} collapsed={!open} />
        </div>

        <AccountCard account={account} active={onProfile} collapsed={!open} onLogout={askLogout} />

        <button
          type="button"
          onClick={onToggle}
          title={open ? "Ciutkan sidebar" : "Buka sidebar"}
          aria-label={open ? "Ciutkan sidebar" : "Buka sidebar"}
          aria-expanded={open}
          className={cn(
            "absolute top-[39px] -right-[14px] flex size-7 items-center justify-center rounded-[14px] border border-[#eadfe2] bg-white text-[#9b1b3d] shadow-[0_1px_3px_rgba(28,18,23,0.08)] transition hover:bg-[#fdf0f3]",
            FOCUS,
          )}
        >
          {open ? (
            <PanelLeftClose aria-hidden="true" className="size-4" strokeWidth={1.8} />
          ) : (
            <PanelLeftOpen aria-hidden="true" className="size-4" strokeWidth={1.8} />
          )}
        </button>
      </aside>

      {/* MOBILE */}
      <aside
        aria-label="Navigasi admin mobile"
        className={cn(
          PANEL,
          "fixed top-0 left-0 z-50 w-56 px-4 transition-transform duration-300 ease-out md:hidden",
          open ? "pointer-events-auto translate-x-0" : "pointer-events-none -translate-x-full",
        )}
      >
        <div className="flex min-h-0 w-full flex-1 flex-col gap-8">
          <div className="flex items-center justify-between gap-2">
            <Logo />
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup sidebar"
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full text-[#5c4b50] transition hover:bg-white hover:text-[#9b1b3d]",
                FOCUS,
              )}
            >
              <X aria-hidden="true" className="size-4" strokeWidth={2} />
            </button>
          </div>
          <NavList items={ADMIN_NAV_ITEMS} isActive={isActive} onNavigate={onClose} />
        </div>

        <AccountCard account={account} active={onProfile} onLogout={askLogout} onNavigate={onClose} />
      </aside>

      <LogoutModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleConfirmLogout}
        isLoading={isLoggingOut}
      />
    </>
  );
}

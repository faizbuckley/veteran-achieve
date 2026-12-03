"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/ui/navbar";
import { LogoutModal } from "@/components/ui/logout-alert";
import { AccountLink } from "@/components/ui/account-link";
import {
  Bell,
  Bookmark,
  Calendar,
  Crown,
  FileText,
  Flag,
  GraduationCap,
  LogOut,
  Menu,
  Mic,
  PanelLeftClose,
  Trophy,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export interface SidebarProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  highlight?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Beranda", href: "/beranda", icon: Flag },
  { label: "Daftar Lomba", href: "/lomba", icon: Trophy },
  { label: "Cari Tim", href: "/cari-tim", icon: Users },
  { label: "Cari Mentor", href: "/cari-mentor", icon: GraduationCap },
  { label: "Sesi Mentoring", href: "/mentoring", icon: Calendar },
  { label: "Lomba Saya", href: "/lomba-saya", icon: FileText },
  { label: "Bookmark", href: "/bookmark", icon: Bookmark },
  { label: "Seminar", href: "/seminar", icon: Mic },
  { label: "Notifikasi", href: "/notifikasi", icon: Bell },
  {
    label: "Paket & Membership",
    href: "/membership",
    icon: Crown,
    badge: "Upgrade",
    highlight: true,
  },
];

export function Sidebar({ open, onToggle, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
      setShowLogoutModal(false);
    }
  };

  const displayName = user?.name || "Pengguna";
  const campusOrEmail = user?.campus?.name
    ? `Mahasiswa ${user.campus.name}`
    : user?.email || "";

  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 1)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U";

  return (
    <>
      {/* DESKTOP */}
      <aside
        id="app-sidebar"
        aria-label="Navigasi utama"
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-rose-100/90 bg-white py-4 text-slate-700 transition-all duration-200 md:flex",
          open ? "w-64 px-3" : "w-16 items-center px-2",
        )}
      >
        {/* Top Bar */}
        <div
          className={cn(
            "mb-4 flex shrink-0 items-center",
            open ? "justify-between px-2" : "justify-center",
          )}
        >
          {open && (
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 items-center justify-center rounded-lg bg-card text-sm font-bold text-white shadow-sm">
                <BrandLogo />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onToggle}
            title={open ? "Ciutkan sidebar" : "Buka sidebar"}
            aria-label={open ? "Ciutkan sidebar" : "Buka sidebar"}
            aria-expanded={open}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-rose-50 hover:text-[#991B22]"
          >
            {open ? (
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.8} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.8} />
            )}
          </button>
        </div>

        {/* Daftar Menu Navigasi */}
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const IconComponent = item.icon;
            const isActive =
              pathname === item.href || pathname?.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                title={!open ? item.label : undefined}
                aria-label={item.label}
                className={cn(
                  "group relative flex items-center rounded-xl py-2.5 text-[13px] font-medium transition",
                  open ? "justify-between gap-2 px-3" : "h-10 w-10 justify-center",
                  item.highlight
                    ? cn(
                        "border border-amber-300/80 bg-gradient-to-r from-amber-100/90 via-amber-50 to-orange-100/80 font-semibold text-amber-950 shadow-[0_2px_10px_rgba(245,158,11,0.14)] hover:brightness-98",
                        isActive && "ring-2 ring-amber-400/70",
                      )
                    : isActive
                      ? "bg-rose-50 font-semibold text-[#991B22]"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                )}
              >
                <span
                  className={cn(
                    "flex min-w-0 items-center",
                    open ? "gap-3" : "justify-center",
                  )}
                >
                  <IconComponent
                    className={cn(
                      "h-4 w-4 shrink-0",
                      item.highlight
                        ? "text-amber-700"
                        : isActive
                          ? "text-[#991B22]"
                          : "text-slate-500 group-hover:text-slate-800",
                    )}
                    strokeWidth={1.8}
                  />
                  {open && <span className="truncate">{item.label}</span>}
                </span>

                {open && item.badge && (
                  <span className="shrink-0 rounded-full bg-[#991B22] px-2 py-0.5 text-[10px] font-semibold text-white">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bawah */}
        <div className="mt-3 shrink-0 border-t border-slate-100 pt-3">
          {open ? (
            <div className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5">
              <AccountLink className="gap-2.5 p-1">
                {user?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-rose-200"
                  />
                ) : (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-xs font-bold text-[#991B22]">
                    {initials}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-900">
                    {displayName}
                  </p>
                  {campusOrEmail && (
                    <p className="truncate text-[11px] text-slate-500">
                      {campusOrEmail}
                    </p>
                  )}
                </div>
              </AccountLink>

              <button
                type="button"
                onClick={() => setShowLogoutModal(true)}
                title="Keluar akun"
                aria-label="Keluar akun"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-[#991B22]"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <AccountLink className="p-1">
                {user?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-full object-cover ring-1 ring-rose-200"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-100 text-xs font-bold text-[#991B22]">
                    {initials}
                  </div>
                )}
              </AccountLink>

              <button
                type="button"
                onClick={() => setShowLogoutModal(true)}
                title="Keluar akun"
                aria-label="Keluar akun"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-[#991B22]"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* MOBILE */}
      <aside
        aria-label="Navigasi mobile"
        className={cn(
          "fixed top-0 left-0 z-50 flex h-screen w-64 flex-col border-r border-white/60 bg-white/85 px-3 py-5 text-slate-700 shadow-[0_20px_50px_rgba(15,23,42,0.16)] backdrop-blur-2xl transition-transform duration-300 ease-out md:hidden",
          open ? "pointer-events-auto translate-x-0" : "pointer-events-none -translate-x-full",
        )}
      >
        <div className="mb-5 flex shrink-0 items-center justify-between px-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 items-center justify-center rounded-lg bg-card text-sm font-bold text-white shadow-sm">
              <BrandLogo />
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup sidebar"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-rose-50 hover:text-[#991B22]"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
          {NAV_ITEMS.map((item) => {
            const IconComponent = item.icon;
            const isActive =
              pathname === item.href || pathname?.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[13px] font-medium transition",
                  item.highlight
                    ? cn(
                        "border border-amber-300/80 bg-gradient-to-r from-amber-100/90 via-amber-50 to-orange-100/80 font-semibold text-amber-950 shadow-[0_2px_10px_rgba(245,158,11,0.14)] hover:brightness-98",
                        isActive && "ring-2 ring-amber-400/70",
                      )
                    : isActive
                      ? "bg-rose-50/90 font-semibold text-[#991B22]"
                      : "text-slate-600 hover:bg-white/80 hover:text-slate-900",
                )}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <IconComponent
                    className={cn(
                      "h-4 w-4 shrink-0",
                      item.highlight
                        ? "text-amber-700"
                        : isActive
                          ? "text-[#991B22]"
                          : "text-slate-500",
                    )}
                    strokeWidth={1.8}
                  />
                  <span className="truncate">{item.label}</span>
                </span>

                {item.badge && (
                  <span className="shrink-0 rounded-full bg-[#991B22] px-2 py-0.5 text-[10px] font-semibold text-white">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-3 shrink-0 border-t border-slate-200/70 pt-3">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-white/60 px-2 py-1.5">
            <AccountLink onClick={onClose} className="gap-2.5 p-1">
              {user?.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-rose-200"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-xs font-bold text-[#991B22]">
                  {initials}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-slate-900">
                  {displayName}
                </p>
                {campusOrEmail && (
                  <p className="truncate text-[11px] text-slate-500">
                    {campusOrEmail}
                  </p>
                )}
              </div>
            </AccountLink>

            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              title="Keluar akun"
              aria-label="Keluar akun"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-[#991B22]"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </aside>

      {/* MODAL KONFIRMASI LOGOUT */}
      <LogoutModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleConfirmLogout}
        isLoading={isLoggingOut}
      />
    </>
  );
}
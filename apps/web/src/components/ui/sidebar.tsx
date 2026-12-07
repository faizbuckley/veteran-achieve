"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutModal } from "@/components/ui/logout-alert";
import { AccountLink } from "@/components/ui/account-link";
import {
  Bell,
  Bookmark,
  Calendar,
  Clock,
  Crown,
  FileText,
  Flag,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Trophy,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useMentorDashboard } from "@/hooks/useMentorDashboard";
import { isAdmin } from "@/lib/admin";
import { isMentor } from "@/lib/mentor-dashboard";
import { TIER_LABEL } from "@/lib/mentors";
import { cn } from "@/lib/utils";

// Figma: komponen "Sidebar Aplikasi" (node 341:3628). Terbuka 224px, tertutup 72px.

export interface SidebarProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Menu Paket: kartu emas dengan pil. */
  highlight?: boolean;
  /** Aktif hanya bila alamatnya sama persis (Dashboard mentor). */
  exact?: boolean;
  /** Halaman belum dibangun: tampil tapi tidak bisa dibuka. */
  soon?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Beranda", href: "/beranda", icon: Flag },
  { label: "Daftar Lomba", href: "/lomba", icon: Trophy },
  { label: "Cari Tim", href: "/cari-tim", icon: Users },
  { label: "Cari Mentor", href: "/cari-mentor", icon: GraduationCap },
  { label: "Jadwal Sesi", href: "/mentoring", icon: Calendar },
  { label: "Lomba Saya", href: "/lomba-saya", icon: FileText },
  { label: "Bookmark", href: "/bookmark", icon: Bookmark },
  { label: "Seminar", href: "/seminar", icon: Mic },
  { label: "Notifikasi", href: "/notifikasi", icon: Bell },
  { label: "Paket", href: "/membership", icon: Crown, highlight: true },
];

/** Hanya untuk akun admin: pintu masuk ke Panel Admin. */
const ADMIN_ENTRY: NavItem = { label: "Panel Admin", href: "/admin", icon: ShieldCheck };

/** Hanya untuk akun mentor: pintu masuk ke mode mentor dari sidebar mahasiswa. */
const MENTOR_ENTRY: NavItem = { label: "Mode Mentor", href: "/mentor", icon: LayoutDashboard, exact: true };

// Figma: "Sidebar Mentor" (instance di 15. Dashboard dan Ketersediaan Mentor).
const MENTOR_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/mentor", icon: Flag, exact: true },
  { label: "Lomba Dibimbing", href: "/mentor/lomba", icon: Trophy, soon: true },
  { label: "Permintaan Sesi", href: "/mentor#permintaan", icon: FileText },
  { label: "Ketersediaan", href: "/mentor/ketersediaan", icon: Calendar },
  { label: "Riwayat Sesi", href: "/mentor/riwayat", icon: Clock, soon: true },
  { label: "Honor", href: "/mentor/honor", icon: Wallet, soon: true },
];

export const PANEL =
  "flex h-screen flex-col justify-between gap-6 rounded-r-[20px] border-y border-r border-[#eadfe2] bg-[#fcf6f2] py-6 shadow-[16px_24px_24px_rgba(74,13,31,0.05),6px_8px_12px_rgba(74,13,31,0.08),1px_1px_1px_rgba(74,13,31,0.06)]";
export const FOCUS = "outline-none focus-visible:ring-3 focus-visible:ring-[#9b1b3d]/40";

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

  const { data: mentor } = useMentorDashboard();
  const mentorAccount = isMentor(user);
  const mentorMode = mentorAccount && (pathname === "/mentor" || !!pathname?.startsWith("/mentor/"));
  const entries = [...(mentorAccount ? [MENTOR_ENTRY] : []), ...(isAdmin(user) ? [ADMIN_ENTRY] : [])];
  const items = mentorMode
    ? MENTOR_NAV_ITEMS
    : [...NAV_ITEMS.slice(0, -1), ...entries, NAV_ITEMS[NAV_ITEMS.length - 1]!];

  const isActive = (item: Pick<NavItem, "href" | "exact">) =>
    pathname === item.href || (!item.exact && !!pathname?.startsWith(`${item.href}/`));
  const onProfile = isActive({ href: "/profil" });

  const account: AccountInfo = {
    name: user?.name || "Pengguna",
    subtitle: mentorMode
      ? mentor
        ? `Mentor · ${TIER_LABEL[mentor.tier]}`
        : "Mentor"
      : user?.campus?.name
        ? `Mahasiswa ${user.campus.name}`
        : user?.email || "",
    avatarUrl: user?.avatarUrl ?? null,
  };
  const askLogout = () => setShowLogoutModal(true);

  return (
    <>
      {/* DESKTOP */}
      <aside
        id="app-sidebar"
        aria-label="Navigasi utama"
        className={cn(
          PANEL,
          "sticky top-0 z-30 hidden shrink-0 transition-[width] duration-200 md:flex",
          open ? "w-56 px-4" : "w-18 items-center px-4",
        )}
      >
        <div className={cn("flex min-h-0 w-full flex-1 flex-col gap-8", !open && "items-center")}>
          <Logo collapsed={!open} />
          <NavList items={items} isActive={isActive} collapsed={!open} />
        </div>

        <AccountCard account={account} active={onProfile} collapsed={!open} onLogout={askLogout} />

        {/* Figma: "Tombol buka-tutup", menempel di tepi kanan sidebar. */}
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

      {/* MOBILE: isi drawer sama dengan sidebar terbuka. */}
      <aside
        aria-label="Navigasi mobile"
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
          <NavList items={items} isActive={isActive} onNavigate={onClose} />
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

/** Figma: "Logo/VAchieve" 150px. Saat tertutup hanya tanda centang V dari wordmark yang sama. */
export function Logo({ collapsed = false }: { collapsed?: boolean }) {
  // Sudah login: logo kembali ke Beranda, bukan landing page.
  const { user } = useAuth();
  return (
    <Link
      href={user ? "/beranda" : "/"}
      aria-label={user ? "Veteran Achieve, ke Beranda" : "Veteran Achieve, ke halaman utama"}
      className={cn("flex h-[58px] shrink-0 items-center justify-center rounded-lg", FOCUS, !collapsed && "px-[1.3px]")}
    >
      {collapsed ? (
        <img src="/img/sidebar/mark-vachieve.svg" alt="" width={28} height={34.2225} className="block" />
      ) : (
        <img src="/img/sidebar/wordmark-vachieve.svg" alt="" width={147.42} height={34.2225} className="block" />
      )}
    </Link>
  );
}

export function NavList({
  items,
  isActive,
  collapsed = false,
  onNavigate,
}: {
  items: NavItem[];
  isActive: (item: NavItem) => boolean;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 py-1">
      <ul className={cn("flex flex-col gap-1.5", collapsed && "items-center")}>
        {items.map((item) => (
          <li key={item.href} className={collapsed ? "w-10" : "w-full"}>
            {item.highlight ? (
              <PaketLink item={item} active={isActive(item)} collapsed={collapsed} onNavigate={onNavigate} />
            ) : (
              <MenuLink item={item} active={isActive(item)} collapsed={collapsed} onNavigate={onNavigate} />
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

interface LinkProps {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}

/** Figma: "Navigation / Sidebar Item". Aktif = latar putih dengan garis jingga. */
function MenuLink({ item, active, collapsed, onNavigate }: LinkProps) {
  const Icon = item.icon;
  if (item.soon) {
    // Halaman belum dibangun: tetap tampil sesuai Figma, tapi tidak bisa diklik.
    return (
      <span
        aria-disabled="true"
        title={`${item.label} segera hadir`}
        className={cn(
          "flex h-11 cursor-not-allowed items-center rounded-lg border border-transparent text-sm leading-5 font-semibold text-[#5c4b50]/60",
          collapsed ? "w-10 justify-center" : "w-full gap-3 px-3",
        )}
      >
        <Icon aria-hidden="true" className="size-5 shrink-0 text-[#9b1b3d]/50" strokeWidth={1.8} />
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            <span className="shrink-0 rounded-full bg-white px-1.5 py-0.5 text-[10px] leading-3 font-semibold text-[#7d6a70]">
              Segera
            </span>
          </>
        )}
        {collapsed && <span className="sr-only">{item.label}, segera hadir</span>}
      </span>
    );
  }
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-11 items-center rounded-lg border text-sm leading-5 font-semibold transition-colors",
        FOCUS,
        collapsed ? "w-10 justify-center" : "w-full gap-3 px-3",
        active
          ? "border-[rgba(234,145,93,0.7)] bg-white text-[#7a1530]"
          : "border-transparent text-[#5c4b50] hover:bg-white/70 hover:text-[#7a1530]",
      )}
    >
      <Icon aria-hidden="true" className="size-5 shrink-0 text-[#9b1b3d]" strokeWidth={1.8} />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
}

/** Figma: "Menu Paket Sorotan". Default berpil "Upgrade", aktif berpil "Aktif". */
function PaketLink({ item, active, collapsed, onNavigate }: LinkProps) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-11 items-center rounded-xl bg-linear-to-r text-[#4a0e1e] transition",
        FOCUS,
        collapsed ? "w-10 justify-center" : "w-[190px] max-w-full gap-2.5 pr-2.5 pl-3",
        active
          ? "border-2 border-[#9b1b3d] from-[#ffc857] to-[#f8d3b8] shadow-[0_4px_4px_rgba(255,200,87,0.28)]"
          : "border border-[#ffc857] from-[rgba(255,200,87,0.55)] to-[rgba(248,211,184,0.55)] shadow-[0_1px_4px_rgba(255,200,87,0.28)] hover:from-[rgba(255,200,87,0.75)] hover:to-[rgba(248,211,184,0.75)]",
      )}
    >
      <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.8} />
      {!collapsed && (
        <>
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{item.label}</span>
          <span className="shrink-0 rounded-full bg-[#9b1b3d] px-[7px] py-0.5 text-[10px] font-bold text-white">
            {active ? "Aktif" : "Upgrade"}
          </span>
        </>
      )}
    </Link>
  );
}

export interface AccountInfo {
  name: string;
  subtitle: string;
  avatarUrl: string | null;
}

/** Figma: "Kartu akun". Kartu menuju profil; tombol keluar tetap tersedia. */
export function AccountCard({
  account,
  active,
  collapsed = false,
  onLogout,
  onNavigate,
}: {
  account: AccountInfo;
  active: boolean;
  collapsed?: boolean;
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  const initial = account.name.trim()[0]?.toUpperCase() || "U";
  const avatar = account.avatarUrl ? (
    <img
      src={account.avatarUrl}
      alt=""
      referrerPolicy="no-referrer"
      className="size-[38px] shrink-0 rounded-full border border-[#fbdde4] object-cover"
    />
  ) : (
    <span className="flex size-[38px] shrink-0 items-center justify-center rounded-full border border-[#fbdde4] bg-white text-base leading-6 font-semibold text-[#7a1530]">
      {initial}
    </span>
  );

  const logoutButton = (
    <button
      type="button"
      onClick={onLogout}
      title="Keluar akun"
      aria-label="Keluar akun"
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg text-[#5c4b50] transition hover:bg-white hover:text-[#9b1b3d]",
        FOCUS,
      )}
    >
      <LogOut aria-hidden="true" className="size-4" strokeWidth={1.8} />
    </button>
  );

  const card = cn(
    "rounded-2xl border border-[#9b1b3d] transition-colors",
    active ? "bg-[rgba(155,27,61,0.12)]" : "bg-[rgba(155,27,61,0.05)]",
  );

  if (collapsed) {
    return (
      <div className="flex shrink-0 flex-col items-center gap-2">
        {/* Tertutup: cukup foto profil, tanpa kartu bergaris. */}
        <AccountLink
          onClick={onNavigate}
          className={cn(
            "justify-center rounded-full bg-transparent hover:bg-transparent",
            active && "ring-2 ring-[#9b1b3d] ring-offset-2 ring-offset-[#fcf6f2]",
          )}
        >
          {avatar}
        </AccountLink>
        {logoutButton}
      </div>
    );
  }

  return (
    <div className={cn(card, "flex w-full shrink-0 items-center gap-1 py-3 pr-1.5 pl-2.5")}>
      <AccountLink onClick={onNavigate} className="flex-1 gap-2.5 rounded-xl bg-transparent hover:bg-transparent">
        {avatar}
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-sm leading-5 font-semibold text-[#1c1316]">{account.name}</span>
          {account.subtitle && (
            <span className="truncate text-xs leading-4 font-medium text-[#5c4b50]">{account.subtitle}</span>
          )}
        </span>
      </AccountLink>
      {logoutButton}
    </div>
  );
}

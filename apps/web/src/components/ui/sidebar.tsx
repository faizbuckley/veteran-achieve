"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

const NAV_ITEMS = [
  { label: "Beranda", href: "/beranda", icon: "⌂" },
  { label: "Daftar Lomba", href: "/lomba", icon: "🏆" },
  { label: "Cari Tim", href: "/cari-tim", icon: "👥" },
  { label: "Cari Mentor", href: "/cari-mentor", icon: "🎓" },
  { label: "Sesi Mentoring", href: "/mentoring", icon: "💬" },
  { label: "Lomba Saya", href: "/lomba-saya", icon: "📋" },
  { label: "Bookmark", href: "/bookmark", icon: "🔖" },
  { label: "Seminar", href: "/seminar", icon: "🎙" },
  { label: "Paket & Membership", href: "/membership", icon: "✦" },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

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
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-rose-100/80 bg-white px-3 py-5 text-slate-700">
      {/* Header Brand */}
      <div className="mb-5 flex shrink-0 items-center gap-2.5 px-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#991B22] text-sm font-bold text-white">
          V
        </div>
        <span className="text-base font-bold leading-tight tracking-tight text-[#991B22]">
          Veteran
          <br />
          Achieve
        </span>
      </div>

      {/* Menu Navigasi */}
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href || pathname?.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                isActive
                  ? "bg-rose-50 font-semibold text-[#991B22]"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span className="w-4 text-center text-xs opacity-80">
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Profil & Tombol Ikon Pintu Logout di Samping Nama */}
      <div className="mt-3 shrink-0 border-t border-slate-100 pt-3">
        <div className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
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
          </div>

          <button
            type="button"
            onClick={logout}
            title="Keluar akun"
            aria-label="Keluar akun"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-[#991B22]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
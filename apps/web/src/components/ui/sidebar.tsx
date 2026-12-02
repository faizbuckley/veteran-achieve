import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

interface NavItem {
  label: string;
  to: string;
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Beranda", to: "/beranda", icon: "⌂" },
  { label: "Daftar Lomba", to: "/lomba", icon: "🏆" },
  { label: "Cari Tim", to: "/cari-tim", icon: "👥" },
  { label: "Cari Mentor", to: "/cari-mentor", icon: "🎓" },
  { label: "Sesi Mentoring", to: "/mentoring", icon: "💬" },
  { label: "Lomba Saya", to: "/lomba-saya", icon: "📋" },
  { label: "Bookmark", to: "/bookmark", icon: "🔖" },
  { label: "Seminar", to: "/seminar", icon: "🎙" },
  { label: "Paket & Membership", to: "/membership", icon: "✦" },
];

export function Sidebar() {
  const { user, logout } = useAuth();

  const displayName = user?.name || "Pengguna";
  const campusOrEmail = user?.campus?.name
    ? `Mahasiswa ${user.campus.name}`
    : user?.email || "";

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 1)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";

  return (
    <aside className="flex w-60 shrink-0 flex-col justify-between border-r border-rose-100/80 bg-white px-3 py-5 text-slate-700">
      <div>
        {/* Brand Logo */}
        <div className="mb-6 flex items-center gap-2.5 px-2">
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
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                  isActive
                    ? "bg-rose-50 font-semibold text-[#991B22]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              <span className="w-4 text-center text-xs opacity-80">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Profil Akun Login */}
      <div className="mt-6 border-t border-slate-100 pt-4">
        <div className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
          {user?.avatarUrl ? (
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
          className="mt-2 w-full rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-500 transition hover:bg-rose-50 hover:text-[#991B22]"
        >
          Keluar akun
        </button>
      </div>
    </aside>
  );
}
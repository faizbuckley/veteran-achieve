import { Outlet } from "react-router-dom";
import { Sidebar } from "../components/ui/sidebar";

export function AppLayout() {
  return (
    <div className="flex min-h-screen bg-[#FAF8F8] text-slate-900">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="min-w-0 flex-1 px-6 py-5 lg:px-8">
          <Outlet />
        </main>

        {/* Footer */}
        <footer className="mt-10 border-t border-slate-200/80 bg-white px-6 py-4 text-xs text-slate-500 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-[#991B22]">Veteran Achieve</p>
              <p className="text-[11px] text-slate-400">
                UPN “Veteran” Jakarta
              </p>
            </div>
            <div className="flex items-center gap-5 text-[11px]">
              <span>Daftar Lomba</span>
              <span>Seminar</span>
              <span>Bookmark</span>
            </div>
            <p className="text-[11px] text-slate-400">
              © 2026 Veteran Achieve
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
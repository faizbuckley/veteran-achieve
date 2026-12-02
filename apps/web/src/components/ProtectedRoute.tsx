"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "../context/AuthContext";

interface ProtectedRouteProps {
  children: ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      const search =
        typeof window !== "undefined" ? window.location.search : "";
      const currentPath = `${pathname || "/beranda"}${search}`;
      const safeReturnTo =
        currentPath.startsWith("/") && !currentPath.startsWith("//")
          ? currentPath
          : "/beranda";

      router.replace(`/login?returnTo=${encodeURIComponent(safeReturnTo)}`);
    }
  }, [loading, user, pathname, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F8] text-slate-600">
        <div className="flex items-center gap-3 text-xs sm:text-sm">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#991B22] border-t-transparent" />
          <span>Memeriksa sesi login...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <>{children}</>;
}
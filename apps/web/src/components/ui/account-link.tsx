"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface AccountLinkProps {
  /** Avatar dan nama pengguna. */
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

/** Kotak profil di sidebar: sekali klik langsung ke halaman profil. */
export function AccountLink({ children, className, onClick }: AccountLinkProps) {
  const pathname = usePathname();
  const onProfile = pathname === "/profil" || pathname?.startsWith("/profil/");

  return (
    <Link
      href="/profil"
      onClick={onClick}
      aria-label="Profil saya"
      aria-current={pathname === "/profil" ? "page" : undefined}
      title="Profil saya"
      className={cn(
        "flex min-w-0 items-center rounded-xl transition hover:bg-rose-50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        onProfile && "bg-rose-100/80",
        className,
      )}
    >
      {children}
    </Link>
  );
}

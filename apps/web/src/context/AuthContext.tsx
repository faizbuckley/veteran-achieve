"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  campus?: { id: string; name: string } | null;
  roles?: Array<{ role: string } | string>;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// Next.js hanya menyisipkan env yang ditulis lengkap (process.env.NEXT_PUBLIC_*) ke browser.
const envApiUrl = process.env.NEXT_PUBLIC_API_URL;
export const API_BASE = envApiUrl && envApiUrl.trim() ? envApiUrl.trim() : "http://localhost:4000";

function normalizeUser(raw: unknown): AuthUser | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const nestedUser =
    r.user && typeof r.user === "object"
      ? (r.user as Record<string, unknown>)
      : r;

  const id = String(nestedUser.id ?? "");
  const email = String(nestedUser.email ?? "");
  if (!id && !email) return null;

  const name =
    typeof nestedUser.name === "string" && nestedUser.name.trim()
      ? nestedUser.name.trim()
      : email.split("@")[0] || "Pengguna";

  const avatarUrl =
    typeof nestedUser.avatarUrl === "string"
      ? nestedUser.avatarUrl
      : typeof nestedUser.avatar_url === "string"
        ? nestedUser.avatar_url
        : null;

  const campus =
    nestedUser.campus && typeof nestedUser.campus === "object"
      ? {
          id: String((nestedUser.campus as Record<string, unknown>).id ?? ""),
          name: String((nestedUser.campus as Record<string, unknown>).name ?? ""),
        }
      : null;

  return {
    id,
    name,
    email,
    avatarUrl,
    campus,
    roles: Array.isArray(nestedUser.roles) ? nestedUser.roles : [],
  };
}

async function fetchCurrentUser(): Promise<AuthUser | null> {
  try {
    const res = await fetch(`${API_BASE}/api/me`, {
      credentials: "include",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return normalizeUser(json?.data ?? json);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    fetchCurrentUser().then((nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const refreshUser = useCallback(async () => {
    const nextUser = await fetchCurrentUser();
    setUser(nextUser);
    setLoading(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch(`${API_BASE}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setUser(null);
      window.location.assign("/login");
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus digunakan di dalam AuthProvider");
  return ctx;
}
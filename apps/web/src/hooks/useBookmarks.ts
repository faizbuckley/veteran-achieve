"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

// Bookmark disimpan di browser selama data lomba masih dummy: API bookmark
// (POST /kegiatan/:id/bookmark) menolak ID yang tidak ada di database.

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function read(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? "[]";
  } catch {
    return "[]";
  }
}

function parse(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function useBookmarks(userId: string | undefined) {
  const key = `va:bookmarks:${userId ?? "anon"}`;
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => "[]",
  );
  const ids = useMemo(() => parse(raw), [raw]);

  const toggle = useCallback(
    (id: string) => {
      const current = parse(read(key));
      const next = current.includes(id) ? current.filter((x) => x !== id) : [id, ...current];
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        return; // Penyimpanan diblokir; biarkan status tidak berubah.
      }
      listeners.forEach((listener) => listener());
    },
    [key],
  );

  return { ids, toggle };
}

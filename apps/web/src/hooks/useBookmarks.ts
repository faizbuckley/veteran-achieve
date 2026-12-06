"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  addBookmark,
  getActivePlan,
  getBookmarks,
  isQuotaExceeded,
  removeBookmark,
  type ActivePlan,
  type BookmarkItem,
  type BookmarkQuota,
} from "@/lib/bookmarks";

// Bookmark disimpan di server per akun (GET /me/bookmarks). Satu store dipakai bersama
// oleh semua tombol Simpan dan halaman Bookmark supaya status dan kuotanya selalu sama.

export interface BookmarkState {
  userId: string | null;
  status: "idle" | "loading" | "ready" | "error";
  items: BookmarkItem[];
  quota: BookmarkQuota;
  plan: ActivePlan | null;
  /** Id lomba yang sedang disimpan atau dihapus. */
  pending: string[];
  /** Dialog "Bookmark kamu sudah penuh" terbuka. */
  quotaFull: boolean;
  /** Pesan gagal terakhir untuk ditampilkan sekali. */
  error: string | null;
}

const EMPTY: BookmarkState = {
  userId: null,
  status: "idle",
  items: [],
  quota: { used: 0, max: null },
  plan: null,
  pending: [],
  quotaFull: false,
  error: null,
};

let state: BookmarkState = EMPTY;
const listeners = new Set<() => void>();

function set(patch: Partial<BookmarkState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function load(userId: string) {
  set({ ...EMPTY, userId, status: "loading" });
  try {
    const [{ items, quota }, plan] = await Promise.all([getBookmarks(), getActivePlan().catch(() => null)]);
    if (state.userId !== userId) return; // Akun berganti selagi memuat.
    set({ status: "ready", items, quota, plan });
  } catch {
    if (state.userId === userId) set({ status: "error" });
  }
}

/** Muat ulang dari server, mis. setelah gagal. */
export function reloadBookmarks() {
  if (state.userId) void load(state.userId);
}

export function closeQuotaDialog() {
  set({ quotaFull: false });
}

export function clearBookmarkError() {
  set({ error: null });
}

const isSaved = (id: string) => state.items.some((item) => item.id === id);

/** Simpan atau hapus satu lomba. Kuota diperiksa server; penuh membuka dialog. */
export async function toggleBookmark(id: string) {
  const userId = state.userId;
  if (!userId || state.pending.includes(id)) return;
  set({ pending: [...state.pending, id], error: null });
  const done = () => set({ pending: state.pending.filter((x) => x !== id) });

  if (isSaved(id)) {
    // Hapus langsung di layar; dikembalikan bila server menolak.
    const before = { items: state.items, quota: state.quota };
    set({
      items: state.items.filter((item) => item.id !== id),
      quota: { ...state.quota, used: Math.max(0, state.quota.used - 1) },
    });
    try {
      await removeBookmark(id);
    } catch {
      if (state.userId === userId) set({ ...before, error: "Bookmark belum bisa dihapus. Coba lagi." });
    }
    return done();
  }

  try {
    await addBookmark(id);
    // Daftar dimuat ulang supaya kartu dan kuota sama persis dengan server.
    const { items, quota } = await getBookmarks();
    if (state.userId === userId) set({ items, quota });
  } catch (error) {
    if (state.userId !== userId) return done();
    if (isQuotaExceeded(error)) set({ quotaFull: true });
    else set({ error: error instanceof Error ? error.message : "Lomba belum bisa disimpan. Coba lagi." });
  }
  done();
}

/** State bookmark akun yang sedang login; memuat dari server sekali per akun. */
export function useBookmarks() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const snapshot = useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );

  useEffect(() => {
    if (!userId) {
      if (state.userId) set(EMPTY); // Keluar akun: jangan bawa bookmark akun sebelumnya.
      return;
    }
    if (state.userId !== userId) void load(userId);
  }, [userId]);

  const current = snapshot.userId === userId ? snapshot : EMPTY;
  return {
    ...current,
    ids: current.items.map((item) => item.id),
    isSaved: (id: string) => current.items.some((item) => item.id === id),
    isPending: (id: string) => current.pending.includes(id),
    toggle: toggleBookmark,
  };
}

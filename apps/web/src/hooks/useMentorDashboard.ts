"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@/context/AuthContext";
import { getOwnMentor, isMentor, type OwnMentor } from "@/lib/mentor-dashboard";

// Satu store untuk dashboard, ketersediaan, dan kartu akun di sidebar mentor,
// supaya semua bagian memakai data GET /mentors/me yang sama.

interface MentorState {
  userId: string | null;
  status: "idle" | "loading" | "ready" | "error";
  data: OwnMentor | null;
  error: string | null;
}

const EMPTY: MentorState = { userId: null, status: "idle", data: null, error: null };

let state: MentorState = EMPTY;
const listeners = new Set<() => void>();

function set(patch: Partial<MentorState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function load(userId: string, quiet = false) {
  if (!quiet) set({ userId, status: "loading", error: null });
  try {
    const data = await getOwnMentor();
    if (state.userId === userId) set({ status: "ready", data, error: null });
  } catch (error) {
    if (state.userId !== userId) return;
    const message = error instanceof Error ? error.message : "Dashboard mentor belum bisa dimuat.";
    // Data lama tetap tampil bila hanya muat ulang yang gagal.
    set(state.data && quiet ? { error: message } : { status: "error", error: message });
  }
}

/** Muat ulang dari server setelah aksi (terima, tambah slot, dst.) tanpa layar memuat. */
export function reloadMentor(quiet = true) {
  if (state.userId) return load(state.userId, quiet);
  return Promise.resolve();
}

export function useMentorDashboard() {
  const { user, loading: authLoading } = useAuth();
  const mentor = isMentor(user);
  const userId = mentor ? user!.id : null;
  const snapshot = useSyncExternalStore(subscribe, () => state, () => EMPTY);

  useEffect(() => {
    if (!userId) {
      if (state.userId) set(EMPTY);
      return;
    }
    if (state.userId !== userId) {
      state = { ...EMPTY, userId };
      void load(userId);
    }
  }, [userId]);

  const current = snapshot.userId === userId ? snapshot : EMPTY;
  return { ...current, authLoading, isMentor: mentor };
}

// ---------- Jam bersama untuk hitung mundur, diperbarui tiap menit ----------

let now = Date.now();
const clockListeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribeClock(listener: () => void) {
  clockListeners.add(listener);
  if (!timer) {
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      clockListeners.forEach((l) => l());
    }, 60_000);
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

/** Waktu sekarang (ms), diperbarui tiap menit. Di server bernilai 0. */
export function useNow() {
  return useSyncExternalStore(subscribeClock, () => now, () => 0);
}

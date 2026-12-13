"use client";

import { useSyncExternalStore } from "react";

/**
 * Mode tampilan akun mentor: sidebar mentor atau sidebar mahasiswa.
 * Disimpan di localStorage supaya bertahan antar halaman (mis. saat membuka /profil)
 * sampai mentor sendiri beralih mode.
 */
export type AppMode = "mentor" | "student";

const KEY = "va-app-mode";
const listeners = new Set<() => void>();

function read(): AppMode {
  try {
    return window.localStorage.getItem(KEY) === "student" ? "student" : "mentor";
  } catch {
    return "mentor";
  }
}

export function setAppMode(mode: AppMode) {
  try {
    window.localStorage.setItem(KEY, mode);
  } catch {
    // Penyimpanan tidak tersedia; mode kembali ke default.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Default "mentor": akun mentor selalu mulai dari tampilan mentor. */
export function useAppMode(): AppMode {
  return useSyncExternalStore(subscribe, read, () => "mentor");
}

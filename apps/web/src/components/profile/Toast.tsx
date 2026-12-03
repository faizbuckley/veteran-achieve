/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useSyncExternalStore } from "react";

const VISIBLE_MS = 4000;

// Disimpan di luar komponen supaya pesan tetap ada saat pindah halaman,
// mis. dari form edit kembali ke halaman profil.
let current: string | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function showToast(message: string | null) {
  current = message;
  listeners.forEach((listener) => listener());
}

/** Dipasang sekali di layout /profil. */
export function Toaster() {
  const message = useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => showToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message]);

  // Wadahnya selalu ada supaya pembaca layar menangkap perubahan isinya.
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 top-18 z-50 flex justify-end md:top-6 md:right-8">
      {message && (
        <div className="flex w-full max-w-95 items-center gap-3 rounded-2xl bg-brand-700 py-3 pr-4.5 pl-3 text-white shadow-[0_8px_24px_rgba(77,13,26,0.25)] animate-in fade-in slide-in-from-top-2">
          <img alt="" src="/img/profil/eve-berbinar.png" width={40} height={40} />
          <p className="flex-1 text-sm font-semibold">{message}</p>
        </div>
      )}
    </div>
  );
}

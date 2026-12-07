"use client";

import { useCallback, useEffect, useState } from "react";

type Result<T> = { ok: true; data: T } | { ok: false; message: string };

type State<T> =
  | { status: "loading"; data?: T }
  | { status: "error"; message: string; data?: T }
  | { status: "success"; data: T };

/**
 * Muat data admin dan ulangi saat `loader` berubah (bungkus dengan useCallback).
 * Data lama tetap tampil selama memuat ulang supaya tabel tidak berkedip.
 */
export function useAdminData<T>(loader: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  // Hasil disimpan bersama loader dan percobaan asalnya; hasil untuk permintaan lain berarti sedang memuat.
  const [settled, setSettled] = useState<{ loader: () => Promise<T>; attempt: number; result: Result<T> } | null>(null);
  const [lastData, setLastData] = useState<T | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    loader().then(
      (data) => {
        if (cancelled) return;
        setSettled({ loader, attempt, result: { ok: true, data } });
        setLastData(data);
      },
      (error: unknown) => {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : "Gagal memuat data";
        setSettled({ loader, attempt, result: { ok: false, message } });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [loader, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  let state: State<T>;
  if (!settled || settled.loader !== loader || settled.attempt !== attempt) {
    state = { status: "loading", data: lastData };
  } else if (settled.result.ok) {
    state = { status: "success", data: settled.result.data };
  } else {
    state = { status: "error", message: settled.result.message, data: lastData };
  }

  return { state, reload };
}

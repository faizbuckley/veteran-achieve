"use client";

import { useEffect, useRef } from "react";

// Cloudflare Turnstile (FR-78). Kunci situs diambil dari NEXT_PUBLIC_TURNSTILE_SITE_KEY; kunci rahasia
// ada di server (TURNSTILE_SECRET_KEY). Tanpa kunci situs, widget tidak tampil dan kirim diblokir.
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type TurnstileApi = {
  render: (
    el: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ) => string;
  reset: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadScript() {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Captcha gagal dimuat"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Memberi token captcha ke induk. `null` berarti token habis atau belum ada. */
export function TurnstileField({
  onToken,
  resetKey,
}: {
  onToken: (token: string | null) => void;
  /** Ganti nilainya untuk memuat ulang captcha, misalnya setelah kiriman gagal. */
  resetKey: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<string | null>(null);
  const tokenRef = useRef(onToken);

  useEffect(() => {
    tokenRef.current = onToken;
  });

  useEffect(() => {
    if (!SITE_KEY) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        widgetRef.current = window.turnstile.render(containerRef.current, {
          sitekey: SITE_KEY,
          callback: (token) => tokenRef.current(token),
          "expired-callback": () => tokenRef.current(null),
          "error-callback": () => tokenRef.current(null),
        });
      })
      .catch(() => tokenRef.current(null));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (resetKey === 0 || !widgetRef.current || !window.turnstile) return;
    window.turnstile.reset(widgetRef.current);
    tokenRef.current(null);
  }, [resetKey]);

  if (!SITE_KEY) {
    return (
      <p className="text-sm font-medium text-[#b42318]">
        Captcha belum dikonfigurasi. Isi NEXT_PUBLIC_TURNSTILE_SITE_KEY di apps/web.
      </p>
    );
  }
  return <div ref={containerRef} />;
}

/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { isAdmin } from "@/lib/admin";
import { cn } from "@/lib/utils";
import { NOTICES, type LoginState, type Notice } from "./state";

const MASCOTS = {
  welcome: {
    src: "/img/login/mascot-welcome.png",
    className: "h-[66.5px] w-[90px] lg:-top-[88px] lg:h-[113px] lg:w-[153px]",
  },
  loading: {
    src: "/img/login/mascot-loading.png",
    className: "h-[75.5px] w-[75px] lg:-top-[94px] lg:h-[120.8px] lg:w-[120px]",
  },
  error: {
    src: "/img/mentor/mascot-confused.png",
    className: "h-[69px] w-[75px] lg:-top-[86px] lg:h-[110.4px] lg:w-[120px]",
  },
  warning: {
    src: "/img/login/mascot-thinking.png",
    className: "h-[62px] w-[75px] lg:-top-[77px] lg:h-[99.2px] lg:w-[120px]",
  },
};

const ALERT_STYLES = {
  error: {
    role: "alert",
    icon: "/img/login/icon-circle-alert.svg",
    className: "border-[#f1b5b5] bg-[#fdecec] text-[#9b1c1c]",
  },
  warning: {
    role: "status",
    icon: "/img/login/icon-clock.svg",
    className: "border-[#ebc55c] bg-[#fff6db] text-[#6b4b00]",
  },
};

/** Halaman asal dari ?returnTo=, atau null bila pengguna membuka login langsung. */
function getExplicitReturnTo(): string | null {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("returnTo");
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : null;
}

export default function LoginPanel({ loading, notice }: LoginState) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [redirecting, setRedirecting] = useState(false);

  const isLoading = loading || redirecting;
  // Pesan lama disembunyikan begitu pengguna mencoba masuk lagi.
  const shown: Notice | null = !isLoading && notice ? NOTICES[notice] : null;
  const mascot = MASCOTS[isLoading ? "loading" : (shown?.tone ?? "welcome")];

  // Jika pengguna sudah memiliki sesi aktif, langsung arahkan ke tujuan.
  useEffect(() => {
    if (!authLoading && user && !loading && !redirecting) {
      // Tanpa halaman asal: admin ke Panel Admin, selain itu Beranda (sama dengan homeFor di API).
      router.replace(getExplicitReturnTo() ?? (isAdmin(user) ? "/admin" : "/beranda"));
    }
  }, [authLoading, user, loading, redirecting, router]);

  // Tombol "kembali" dari halaman Google bisa memulihkan halaman ini apa adanya
  // (bfcache), jadi tombolnya harus diaktifkan lagi.
  useEffect(() => {
    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) setRedirecting(false);
    }
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  function signIn() {
    setRedirecting(true);
    // Tanpa returnTo, API memilih tujuan sesuai peran (Panel Admin untuk admin).
    const returnTo = getExplicitReturnTo();
    const query = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : "";
    // Endpoint API (bukan rute Next.js), jadi harus navigasi penuh.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/api/auth/google${query}`);
  }

  return (
    <div className="relative">
      <img
        data-testid="login-mascot"
        src={mascot.src}
        alt=""
        className={cn(
          "pointer-events-none absolute -top-5.5 right-3.5 z-10 object-contain lg:right-7",
          mascot.className,
        )}
      />

      <section
        data-testid="login-card"
        aria-labelledby="login-title"
        className="flex flex-col items-start gap-6 rounded-3xl border border-[#eadfe2] bg-white px-6 py-8 max-[359px]:px-4 shadow-[0_1px_2px_rgba(42,10,20,0.05),0_10px_24px_-4px_rgba(176,18,63,0.08),0_28px_56px_-12px_rgba(176,18,63,0.1)] lg:px-8 lg:py-10"
      >
        <div className="flex flex-col gap-2">
          <h2
            id="login-title"
            className="text-2xl leading-8 font-bold tracking-[-0.12px]"
          >
            Masuk
          </h2>
          <p className="text-base leading-6 text-[#5c4b50]">
            Gunakan akun Google kampus (
            <span className="font-semibold wrap-break-word text-[#1c1316]">
              @mahasiswa.upnvj.ac.id
            </span>
            ) untuk masuk ke Veteran Achieve.
          </p>
        </div>

        {shown && (
          <div
            role={ALERT_STYLES[shown.tone].role}
            className={cn(
              "flex w-full items-start gap-3 rounded-xl border px-4 py-3",
              ALERT_STYLES[shown.tone].className,
            )}
          >
            <img
              src={ALERT_STYLES[shown.tone].icon}
              alt=""
              width={20}
              height={20}
              className="shrink-0"
            />
            <p className="min-w-0 flex-1 text-sm leading-5 wrap-break-word">
              {shown.message}
            </p>
          </div>
        )}

        <Button
          variant="outline"
          onClick={signIn}
          disabled={isLoading}
          aria-busy={isLoading}
          className="h-12 w-full gap-3 rounded-full border-[#747775] bg-white px-4 text-base leading-5.5 font-medium text-[#1f1f1f] hover:bg-[#f8f9fa] hover:text-[#1f1f1f] disabled:border-[#747775]/40 disabled:text-[#1f1f1f]/70 disabled:opacity-100"
        >
          {isLoading ? (
            <img
              src="/img/login/icon-loader.svg"
              alt=""
              className="size-5 animate-spin motion-reduce:animate-none"
            />
          ) : (
            <img
              src="/img/login/icon-google.svg"
              alt=""
              className="size-5"
            />
          )}
          <span>
            {isLoading ? "Menghubungkan ke Google…" : "Continue with Google"}
          </span>
        </Button>

        <div aria-hidden="true" className="h-px w-full bg-[#eadfe2]" />

        <p className="text-sm leading-5 text-[#5c4b50]">
          Mau jadi mentor?{" "}
          <Link
            href="/apply-mentor"
            className="font-semibold text-[#9b1b3d] underline hover:text-[#7a1530]"
          >
            Apply as mentor
          </Link>
        </p>
      </section>
    </div>
  );
}
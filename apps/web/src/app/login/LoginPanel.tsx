/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { isAdmin } from "@/lib/admin";
import { setAppMode } from "@/lib/app-mode";
import { isMentor } from "@/lib/mentor-dashboard";
import { cn } from "@/lib/utils";
import { NOTICES, type LoginState, type Notice } from "./state";

const MASCOTS = {
  welcome: {
    src: "/img/login/eve-melambai.svg",
    className: "h-[62px] w-[68px] lg:-top-[87px] lg:right-12 lg:h-[102px] lg:w-[112px]",
  },
  loading: {
    src: "/img/login/eve-bekerja.svg",
    className: "h-[72px] w-[70px] lg:-top-[98px] lg:right-[30px] lg:h-[119px] lg:w-[115px]",
  },
  error: {
    src: "/img/login/eve-berpikir.svg",
    className: "h-[60px] w-[67px] lg:-top-[85px] lg:right-[33px] lg:h-[99px] lg:w-[110px]",
  },
  warning: {
    src: "/img/login/eve-berpikir.svg",
    className: "h-[54px] w-[60px] lg:-top-[76px] lg:right-[39px] lg:h-[89px] lg:w-[99px]",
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
  const shown: Notice | null = !isLoading && notice ? NOTICES[notice] : null;
  const mascot = MASCOTS[isLoading ? "loading" : (shown?.tone ?? "welcome")];

  useEffect(() => {
    if (!authLoading && user && !loading && !redirecting) {
      const mentor = isMentor(user);
      if (mentor) setAppMode("mentor");
      router.replace(getExplicitReturnTo() ?? (isAdmin(user) ? "/admin" : mentor ? "/mentor" : "/beranda"));
    }
  }, [authLoading, user, loading, redirecting, router]);

  useEffect(() => {
    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) setRedirecting(false);
    }
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  function signIn() {
    setRedirecting(true);
    const returnTo = getExplicitReturnTo();
    const query = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : "";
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
          "pointer-events-none absolute -top-5.5 right-3.5 z-10 object-contain",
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
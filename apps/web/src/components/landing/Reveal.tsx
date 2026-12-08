"use client";

import { useEffect } from "react";

type RevealWindow = Window & { __revealReady?: boolean };

const MODE_SCRIPT = `matchMedia('(prefers-reduced-motion: reduce)').matches?'fade':'full'`;

export function RevealOnScroll() {
  useEffect(() => {
    const root = document.documentElement;
    (window as RevealWindow).__revealReady = true;
    if (!root.hasAttribute("data-reveal-on")) {
      root.setAttribute(
        "data-reveal-on",
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "fade" : "full",
      );
    }

    const finish = (el: HTMLElement) => {
      const delay = parseFloat(el.style.getPropertyValue("--reveal-delay")) || 0;
      window.setTimeout(() => {
        el.removeAttribute("data-reveal");
        el.removeAttribute("data-revealed");
      }, delay + 1300);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          observer.unobserve(el);
          el.setAttribute("data-revealed", "");
          finish(el);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );

    document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return null;
}

const BOOT = `(function(){try{var r=document.documentElement;r.setAttribute('data-reveal-on',${MODE_SCRIPT});setTimeout(function(){if(!window.__revealReady)r.removeAttribute('data-reveal-on')},2500)}catch(e){}})();`;

export function RevealBoot() {
  return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
}

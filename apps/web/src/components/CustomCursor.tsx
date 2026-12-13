"use client";

import { useEffect, useRef, useState } from "react";

const TRAIL_LENGTH = 10;
const HOVER_SELECTOR =
  'a, button, [role="button"], select, label, summary, [data-cursor-hover]';
const MEDIA_QUERY = "(min-width: 1024px) and (pointer: fine)";

export default function CustomCursor() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(MEDIA_QUERY);
    const sync = () => setEnabled(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    root.classList.add("custom-cursor-active");
    return () => root.classList.remove("custom-cursor-active");
  }, [enabled]);

  return enabled ? <CursorLayer /> : null;
}

function CursorLayer() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const cornersRef = useRef<HTMLDivElement>(null);
  const dotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mouse = useRef({ x: 0, y: 0 });
  const trail = useRef(
    Array.from({ length: TRAIL_LENGTH }, () => ({ x: 0, y: 0 })),
  );
  const hovered = useRef<Element | null>(null);
  const started = useRef(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const corners = cornersRef.current;
    if (!wrap || !corners) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const ease = reduceMotion ? 1 : 0.35;
    const scaleEase = reduceMotion ? 1 : 0.2;
    const HOVER_SCALE = 0.30;
    let scale = 1;
    let frame = 0;

    const placeCorners = (el: Element) => {
      const r = el.getBoundingClientRect();
      const pad = 6;
      corners.style.transform = `translate3d(${r.left - pad}px, ${r.top - pad}px, 0)`;
      corners.style.width = `${r.width + pad * 2}px`;
      corners.style.height = `${r.height + pad * 2}px`;
    };

    const hideCorners = () => {
      hovered.current = null;
      corners.style.opacity = "0";
    };

    const tick = () => {
      const goalScale = hovered.current ? HOVER_SCALE : 1;
      scale += (goalScale - scale) * scaleEase;

      const pts = trail.current;
      for (let i = 0; i < pts.length; i++) {
        const goal = i === 0 ? mouse.current : pts[i - 1];
        pts[i].x += (goal.x - pts[i].x) * ease;
        pts[i].y += (goal.y - pts[i].y) * ease;
        const dot = dotRefs.current[i];
        if (dot) {
          dot.style.transform = `translate3d(${pts[i].x}px, ${pts[i].y}px, 0) translate(-50%, -50%) scale(${scale})`;
        }
      }

      const el = hovered.current;
      if (el) {
        if (el.isConnected) placeCorners(el);
        else hideCorners();
      }
      frame = requestAnimationFrame(tick);
    };

    const onMove = (e: MouseEvent) => {
      mouse.current = { x: e.clientX, y: e.clientY };
      wrap.style.opacity = "1";

      if (!started.current) {
        started.current = true;
        trail.current.forEach((p) => {
          p.x = e.clientX;
          p.y = e.clientY;
        });
      }

      const target =
        (e.target as Element | null)?.closest?.(HOVER_SELECTOR) ?? null;
      if (target) {
        hovered.current = target;
        placeCorners(target);
        corners.style.opacity = "1";
      } else {
        hideCorners();
      }
    };

    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget) {
        wrap.style.opacity = "0";
        hideCorners();
      }
    };

    // Layer kursor dipasang sebagai popover (top layer) agar selalu di atas
    // dialog native. Top layer urut sesuai waktu tampil, jadi setiap dialog
    // yang dibuka dibuat setelahnya dan dinaikkan lagi ke atas.
    const raise = () => {
      if (wrap.matches(":popover-open")) wrap.hidePopover();
      wrap.showPopover();
    };
    raise();
    const observer = new MutationObserver((records) => {
      if (records.some((r) => r.target instanceof HTMLDialogElement && r.target.open)) raise();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["open"],
      subtree: true,
    });

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseout", onOut);
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseout", onOut);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      popover="manual"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 m-0 h-full w-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 z-[9999]"
      style={{ opacity: 0 }}
    >
      {Array.from({ length: TRAIL_LENGTH }, (_, i) => {
        const size = Math.round(24 - i * 1.2);
        return (
          <div
            key={i}
            ref={(node) => {
              dotRefs.current[i] = node;
            }}
            className="absolute left-0 top-0 rounded-full"
            style={{
              width: size,
              height: size,
              background:
                "linear-gradient(180deg, #efa17a 0%, #c65864 100%)",
              opacity: 1 - (i / TRAIL_LENGTH) * 0.85,
              zIndex: TRAIL_LENGTH - i,
              transform: "translate3d(-100px, -100px, 0) translate(-50%, -50%)",
            }}
          />
        );
      })}
      <div
        ref={cornersRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[9999] transition-opacity duration-200"
        style={{ opacity: 0 }}
      >
        <span className="absolute left-0 top-0 h-2.5 w-2.5 border-l-2 border-t-2 border-brand-500" />
        <span className="absolute right-0 top-0 h-2.5 w-2.5 border-r-2 border-t-2 border-brand-500" />
        <span className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 border-brand-500" />
        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 border-b-2 border-r-2 border-brand-500" />
      </div>
    </div>
  );
}

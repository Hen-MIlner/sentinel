"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Horizontal swipe pager built on native CSS scroll-snap.
 * The browser decides whether a drag is a sideways swipe or a vertical scroll,
 * so scrolling a panel never changes section by accident.
 */
export function Pager({
  index,
  onIndexChange,
  children,
}: {
  index: number;
  onIndexChange: (i: number) => void;
  children: React.ReactNode[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const target = useRef<number | null>(null);
  const timer = useRef<number | null>(null);
  const count = children.length;

  const currentIndex = useCallback(() => {
    const el = ref.current;
    if (!el || el.clientWidth === 0) return 0;
    return Math.round(el.scrollLeft / el.clientWidth);
  }, []);

  // Move when the bottom bar (or keyboard, or URL hash) changes the index.
  useEffect(() => {
    const el = ref.current;
    if (!el || currentIndex() === index) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.current = index;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => (target.current = null), 700);
    el.scrollTo({ left: index * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  }, [index, currentIndex]);

  // Keep the active page aligned if the window is resized or rotated.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      el.scrollTo({ left: index * el.clientWidth, behavior: "auto" });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [index]);

  // Arrow keys on desktop, but never while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      const next = Math.min(count - 1, Math.max(0, index + (e.key === "ArrowRight" ? 1 : -1)));
      if (next !== index) onIndexChange(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, count, onIndexChange]);

  const onScroll = () => {
    const i = currentIndex();
    if (target.current !== null) {
      if (i === target.current) target.current = null;
      return;
    }
    if (i !== index) onIndexChange(i);
  };

  return (
    <div
      ref={ref}
      onScroll={onScroll}
      className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain"
    >
      {children.map((child, i) => (
        <div
          key={i}
          role="tabpanel"
          aria-hidden={i !== index}
          className="no-scrollbar h-full w-full shrink-0 snap-center snap-always overflow-y-auto overscroll-y-contain"
        >
          {child}
        </div>
      ))}
    </div>
  );
}

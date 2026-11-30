"use client";

import * as React from "react";
import type { LandingParallaxWallState } from "../types/landing.types";

/**
 * Fallback scroll-progress driver for browsers without native CSS Scroll-Driven Animations.
 * With native support or `prefers-reduced-motion: reduce`, no scroll listener runs.
 */
export function useLandingParallaxWall(): LandingParallaxWallState {
  const wallRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const wall = wallRef.current;
    if (!wall || typeof window === "undefined") return;

    const supportsScrollTimeline =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("(animation-timeline: view()) and (animation-range: entry)");
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (supportsScrollTimeline || prefersReducedMotion) return;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const rect = wall.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const raw = (vh - rect.top) / (vh + rect.height);
      wall.style.setProperty("--wall-progress", Math.min(1, Math.max(0, raw)).toFixed(4));
    };
    const onScroll = () => {
      if (rafId === 0) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return { wallRef };
}

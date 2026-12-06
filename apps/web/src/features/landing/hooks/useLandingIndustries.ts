"use client";

import * as React from "react";
import type { LandingIndustriesState } from "../types/landing.types";
import { clamp01 } from "../utils/triangleReveal.utils";

/**
 * Manages active and previous industry indices for smooth crossfade transitions
 * and applies an inner-image parallax fallback when CSS Scroll-Driven Animations
 * (`animation-timeline: view()` + `animation-range: entry`) are unsupported.
 */
export function useLandingIndustries(initialIndex = 0): LandingIndustriesState {
  const [activeIndex, setActiveIndex] = React.useState(initialIndex);
  const [previousIndex, setPreviousIndex] = React.useState<number | null>(null);
  const cardRef = React.useRef<HTMLAnchorElement | null>(null);
  const parallaxStageRef = React.useRef<HTMLDivElement | null>(null);

  const selectIndustry = React.useCallback((nextIndex: number) => {
    setActiveIndex((current) => {
      if (current === nextIndex) return current;
      setPreviousIndex(current);
      return nextIndex;
    });
  }, []);

  React.useEffect(() => {
    const cardEl = cardRef.current;
    const stageEl = parallaxStageRef.current;
    if (!cardEl || !stageEl || typeof window === "undefined") return;

    const supportsScrollDriven =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("(animation-timeline: view()) and (animation-range: entry)");

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (supportsScrollDriven || prefersReducedMotion) {
      return;
    }

    let rafId = 0;
    let isVisible = false;

    const update = () => {
      rafId = 0;
      const vh = window.innerHeight || 1;
      const rect = cardEl.getBoundingClientRect();
      const progress = clamp01((vh - rect.top) / Math.max(1, vh + rect.height));
      const translatePct = (progress * 2 - 1) * 10;
      stageEl.style.transform = `translate3d(0, ${translatePct.toFixed(2)}%, 0)`;
    };

    const schedule = () => {
      if (isVisible && rafId === 0) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries.some((entry) => entry.isIntersecting);
              if (isVisible) schedule();
            },
            { threshold: 0 }
          )
        : null;

    observer?.observe(cardEl);
    if (!observer) {
      isVisible = true;
    }

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      stageEl.style.transform = "";
    };
  }, []);

  return {
    activeIndex,
    previousIndex,
    selectIndustry,
    cardRef,
    parallaxStageRef,
  };
}

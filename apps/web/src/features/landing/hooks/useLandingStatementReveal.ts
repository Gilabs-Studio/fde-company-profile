"use client";

import * as React from "react";
import type { LandingStatementRevealState } from "../types/landing.types";
import { clamp01 } from "../utils/triangleReveal.utils";

const MIN_WORD_OPACITY = 0.1;
const WORD_SPREAD = 0.22;

export function useLandingStatementReveal(wordCount: number): LandingStatementRevealState {
  const trackRef = React.useRef<HTMLDivElement | null>(null);
  const wordRefs = React.useRef<Array<HTMLSpanElement | null>>([]);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  const setWordRef = React.useCallback(
    (index: number) => (el: HTMLSpanElement | null) => {
      wordRefs.current[index] = el;
    },
    []
  );

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  React.useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof window === "undefined") return;

    const applyOpacityAll = (opacity: number) => {
      const value = opacity.toFixed(3);
      for (let i = 0; i < wordCount; i++) {
        const el = wordRefs.current[i];
        if (el) el.style.opacity = value;
      }
    };

    if (reducedMotion) {
      applyOpacityAll(1);
      return;
    }

    let rafId = 0;
    const count = Math.max(1, wordCount);

    const update = () => {
      rafId = 0;
      const rect = track.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const scrollableDistance = Math.max(1, track.offsetHeight - vh);
      const progress = clamp01(-rect.top / scrollableDistance);

      for (let i = 0; i < count; i++) {
        const el = wordRefs.current[i];
        if (!el) continue;

        const start = count === 1 ? 0 : (i / (count - 1)) * (1 - WORD_SPREAD);
        const wordT = clamp01((progress - start) / WORD_SPREAD);
        const opacity = MIN_WORD_OPACITY + wordT * (1 - MIN_WORD_OPACITY);
        el.style.opacity = opacity.toFixed(3);
      }
    };

    const schedule = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [wordCount, reducedMotion]);

  return {
    trackRef,
    setWordRef,
    reducedMotion,
  };
}

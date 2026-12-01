"use client";

import * as React from "react";
import type { LandingHumanAiParallaxState } from "../types/landing.types";
import { clamp01 } from "../utils/triangleReveal.utils";

export function useLandingHumanAiParallax(): LandingHumanAiParallaxState {
  const sectionRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof window === "undefined") return;

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      section.style.setProperty("--human-ai-progress", "0.5");
      return;
    }

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const progress = clamp01((vh - rect.top) / (vh + rect.height));
      section.style.setProperty("--human-ai-progress", progress.toFixed(4));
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
  }, []);

  return { sectionRef };
}

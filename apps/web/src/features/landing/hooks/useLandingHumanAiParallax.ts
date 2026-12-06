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
    let isVisible = true;
    let lastValue = "";

    const update = () => {
      rafId = 0;
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const progress = clamp01((vh - rect.top) / (vh + rect.height));
      const formatted = progress.toFixed(4);
      if (formatted === lastValue) return;
      lastValue = formatted;
      section.style.setProperty("--human-ai-progress", formatted);
    };

    const schedule = () => {
      if (isVisible && rafId === 0) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isVisible = entry.isIntersecting;
          if (isVisible) schedule();
        },
        { rootMargin: "200px 0px", threshold: 0 }
      );
      observer.observe(section);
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
    };
  }, []);

  return { sectionRef };
}

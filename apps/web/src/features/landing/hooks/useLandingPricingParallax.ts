"use client";

import * as React from "react";
import type { LandingPricingParallaxState } from "../types/landing.types";
import { clamp01 } from "../utils/triangleReveal.utils";

const DESKTOP_BREAKPOINT = 640;

/**
 * Provides refs for the #industri -> #harga scroll-driven parallax and applies a
 * lightweight linear fallback only when CSS Scroll-Driven Animations
 * (`animation-timeline: view()` + `animation-range: entry`) are unsupported.
 */
export function useLandingPricingParallax(): LandingPricingParallaxState {
  const industriesRef = React.useRef<HTMLElement | null>(null);
  const pricingRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    const industriesEl = industriesRef.current;
    const pricingEl = pricingRef.current;
    if (!industriesEl || !pricingEl || typeof window === "undefined") return;

    const industryWrap = industriesEl.querySelector<HTMLElement>(".industry-showcase-wrap");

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
      const isDesktop = (window.innerWidth || DESKTOP_BREAKPOINT) >= DESKTOP_BREAKPOINT;

      if (industryWrap) {
        const indRect = industriesEl.getBoundingClientRect();
        const exitProgress = clamp01(-indRect.top / Math.max(1, indRect.height));
        const lagY = exitProgress * (isDesktop ? 120 : 56);
        industryWrap.style.transform = `translate3d(0, ${lagY.toFixed(2)}px, 0)`;
      }

      const pricingRect = pricingEl.getBoundingClientRect();
      const enterProgress = clamp01((vh - pricingRect.top) / Math.max(1, vh * 0.65));
      const riseY = (1 - enterProgress) * (isDesktop ? 96 : 48);
      pricingEl.style.transform = `translate3d(0, ${riseY.toFixed(2)}px, 0)`;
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

    observer?.observe(industriesEl);
    observer?.observe(pricingEl);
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
      if (industryWrap) {
        industryWrap.style.transform = "";
      }
      pricingEl.style.transform = "";
    };
  }, []);

  return { industriesRef, pricingRef };
}

"use client";

import * as React from "react";
import { ReactLenis, type LenisRef } from "lenis/react";
import type { LenisOptions } from "lenis";
import { usePathname } from "@/i18n/routing";
import { isLandingRoute, normalizePathname } from "../utils/landingTransition.utils";

const LENIS_OPTIONS: LenisOptions = {
  autoRaf: true,
  lerp: 0.12,
  smoothWheel: true,
  syncTouch: false,
  wheelMultiplier: 1,
  anchors: true,
  allowNestedScroll: true,
  stopInertiaOnNavigate: true,
  respectReducedMotion: true,
};

/**
 * Provides React Lenis smooth scroll exclusively on public landing routes.
 * - Disabled automatically for prefers-reduced-motion and authenticated portal routes.
 * - Keeps native touch scrolling on mobile/iOS (syncTouch: false) to prevent elastic scroll issues.
 * - Pauses rAF loop when the browser tab is hidden (Page Visibility API).
 * - Immediately resets scroll to top on route navigation without hash targets.
 */
export function LandingSmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const lenisRef = React.useRef<LenisRef | null>(null);
  const lastPathRef = React.useRef<string>(normalizePathname(pathname));
  const [reducedMotion, setReducedMotion] = React.useState(false);

  const isActiveRoute = isLandingRoute(pathname);
  const enabled = isActiveRoute && !reducedMotion;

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

  // Pause Lenis rAF processing when browser tab is backgrounded (battery & thermal hygiene)
  React.useEffect(() => {
    if (!enabled || typeof document === "undefined") return;

    const handleVisibility = () => {
      const lenis = lenisRef.current?.lenis;
      if (!lenis) return;
      if (document.hidden) {
        lenis.stop();
      } else {
        lenis.start();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [enabled]);

  // Reset Lenis virtual scroll state cleanly on SPA route changes
  React.useEffect(() => {
    const normalized = normalizePathname(pathname);
    if (normalized === lastPathRef.current) return;
    lastPathRef.current = normalized;

    if (!enabled || typeof window === "undefined") return;
    if (window.location.hash) return;

    const lenis = lenisRef.current?.lenis;
    if (lenis) {
      lenis.scrollTo(0, { immediate: true, force: true });
    }
  }, [pathname, enabled]);

  if (!enabled) {
    return <>{children}</>;
  }

  return (
    <ReactLenis ref={lenisRef} root options={LENIS_OPTIONS}>
      {children}
    </ReactLenis>
  );
}

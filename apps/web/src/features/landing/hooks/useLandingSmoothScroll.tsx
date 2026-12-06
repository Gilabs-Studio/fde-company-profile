"use client";

import * as React from "react";
import type Lenis from "lenis";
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
 * Provides Lenis smooth scroll exclusively on public landing routes via dynamic import.
 * - Defers loading/instantiating Lenis until idle or first wheel/keydown input so initial hydration TBT stays minimal.
 * - Disabled automatically for prefers-reduced-motion and authenticated portal routes.
 * - Keeps native touch scrolling on mobile/iOS (syncTouch: false) to prevent elastic scroll issues.
 * - Pauses rAF loop when the browser tab is hidden (Page Visibility API).
 * - Immediately resets scroll to top on route navigation without hash targets.
 */
export function LandingSmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const lenisRef = React.useRef<Lenis | null>(null);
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

  // Dynamically load and instantiate Lenis on idle or first scroll/key interaction
  React.useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      return;
    }

    let cancelled = false;
    let loading = false;
    let idleHandle: number | null = null;
    let timerHandle: ReturnType<typeof setTimeout> | null = null;

    const win = window as Window & {
      requestIdleCallback?: (cb: IdleRequestCallback, opts?: IdleRequestOptions) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    const clearDeferred = () => {
      if (idleHandle !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleHandle);
        idleHandle = null;
      }
      if (timerHandle !== null) {
        globalThis.clearTimeout(timerHandle);
        timerHandle = null;
      }
      window.removeEventListener("wheel", triggerInit);
      window.removeEventListener("keydown", triggerInit);
    };

    const initLenis = () => {
      if (cancelled || loading || lenisRef.current) return;
      loading = true;
      clearDeferred();

      void import("lenis")
        .then(({ default: LenisCtor }) => {
          if (cancelled) return;
          const instance = new LenisCtor(LENIS_OPTIONS);
          if (typeof document !== "undefined" && document.hidden) {
            instance.stop();
          }
          lenisRef.current = instance;
        })
        .catch(() => {
          loading = false;
        });
    };

    function triggerInit() {
      initLenis();
    }

    window.addEventListener("wheel", triggerInit, { passive: true, once: true });
    window.addEventListener("keydown", triggerInit, { passive: true, once: true });

    if (typeof win.requestIdleCallback === "function") {
      idleHandle = win.requestIdleCallback(initLenis, { timeout: 1500 });
    } else {
      timerHandle = globalThis.setTimeout(initLenis, 120);
    }

    return () => {
      cancelled = true;
      clearDeferred();
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
    };
  }, [enabled]);

  // Pause Lenis rAF processing when browser tab is backgrounded (battery & thermal hygiene)
  React.useEffect(() => {
    if (!enabled || typeof document === "undefined") return;

    const handleVisibility = () => {
      const lenis = lenisRef.current;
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

    const lenis = lenisRef.current;
    if (lenis) {
      lenis.scrollTo(0, { immediate: true, force: true });
    }
  }, [pathname, enabled]);

  return <>{children}</>;
}

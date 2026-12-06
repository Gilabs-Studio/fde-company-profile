"use client";

import * as React from "react";
import { usePathname, useRouter } from "@/i18n/routing";
import {
  LandingTransitionOverlay,
  type LandingTransitionPhase,
} from "../components/LandingTransitionOverlay";
import {
  capturePageVisualSnapshot,
  clearPageVisualSnapshot,
  isLandingRoute,
  normalizePathname,
  shouldAnimateLandingTransition,
} from "../utils/landingTransition.utils";
import {
  buildTriangleGrid,
  clamp01,
  computeTriangleClipPath,
  drawTriangleRingOverlay,
  drawTriangleTransitionGrid,
  smoothstep,
  type TriangleGrid,
  type TrianglePalette,
} from "../utils/triangleReveal.utils";

const PRIMARY_LANDING_PREFETCH_ROUTES = [
  "/",
  "/cara-kerja",
  "/industry",
  "/about-us",
  "/pricing",
] as const;

// Direct live-to-live gentle choreography (~1.9s total, ZERO black screen):
// 1) Content asli tetap terlihat 100% -> warped wireframe grid blooms gently from center (480ms)
// 2) Outgoing page freezes cleanly in snapshot backdrop while grid pulses softly waiting for next route render
// 3) Next page opens directly over the outgoing page from center outward via triangle clip-path + mosaic ring (1380ms)
const GRID_DURATION_MS = 480;
const REVEAL_DURATION_MS = 1380;
const POPSTATE_RING_DURATION_MS = 720;
const WAIT_TIMEOUT_MS = 2500;

const DEFAULT_PALETTE: TrianglePalette = {
  white: "white",
  silver: "silver",
  charcoal: "dimgray",
  red: "red",
  green: "lime",
  blue: "blue",
};

function readTransitionPalette(): TrianglePalette {
  if (typeof window === "undefined") {
    return DEFAULT_PALETTE;
  }
  const styles = window.getComputedStyle(document.documentElement);
  const pick = (token: string, fallback: string) => {
    const value = styles.getPropertyValue(token).trim();
    return value || fallback;
  };
  return {
    white: pick("--landing-tri-white", DEFAULT_PALETTE.white),
    silver: pick("--landing-tri-silver", DEFAULT_PALETTE.silver),
    charcoal: pick("--landing-tri-charcoal", DEFAULT_PALETTE.charcoal),
    red: pick("--landing-tri-red", DEFAULT_PALETTE.red),
    green: pick("--landing-tri-green", DEFAULT_PALETTE.green),
    blue: pick("--landing-tri-blue", DEFAULT_PALETTE.blue),
  };
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return true;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export type LandingTransitionHref =
  | string
  | {
      pathname?: string | null;
      search?: string | null;
      query?: unknown;
      hash?: string | null;
    };

export interface LandingTransitionContextValue {
  phase: LandingTransitionPhase;
  navigateWithTransition: (href: string) => void;
  handleLinkClick: (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: LandingTransitionHref
  ) => void;
}

const LandingTransitionContext = React.createContext<LandingTransitionContextValue | null>(null);

function hrefToString(href: LandingTransitionHref): string {
  if (typeof href === "string") return href;
  const pathname = href.pathname ?? "";
  let search = "";
  if (typeof href.search === "string" && href.search) {
    search = href.search.startsWith("?") ? href.search : `?${href.search}`;
  } else if (typeof href.query === "string" && href.query) {
    search = href.query.startsWith("?") ? href.query : `?${href.query}`;
  } else if (href.query && typeof href.query === "object") {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(href.query as Record<string, unknown>)) {
      if (v !== undefined && v !== null) {
        params.set(k, String(v));
      }
    }
    const qs = params.toString();
    if (qs) search = `?${qs}`;
  }
  const hash = href.hash ? (href.hash.startsWith("#") ? href.hash : `#${href.hash}`) : "";
  return `${pathname}${search}${hash}`;
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

export function LandingTransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const contentRef = React.useRef<HTMLDivElement | null>(null);
  const snapshotHostRef = React.useRef<HTMLDivElement | null>(null);
  const snapshotScrollerRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = React.useState<LandingTransitionPhase>("idle");
  const [hasSnapshot, setHasSnapshot] = React.useState(false);

  const phaseRef = React.useRef<LandingTransitionPhase>("idle");
  const hasSnapshotRef = React.useRef<boolean>(false);
  const rafIdRef = React.useRef<number>(0);
  const waitTimerRef = React.useRef<number | null>(null);
  const lastPathRef = React.useRef<string>(normalizePathname(pathname));
  const originPathRef = React.useRef<string | null>(null);
  const targetPathRef = React.useRef<string | null>(null);
  const pendingHrefRef = React.useRef<string | null>(null);
  const gridRef = React.useRef<TriangleGrid | null>(null);
  const lastViewportRef = React.useRef<{ w: number; h: number; dpr: number }>({
    w: 0,
    h: 0,
    dpr: 1,
  });
  const paletteRef = React.useRef<TrianglePalette>(DEFAULT_PALETTE);

  const setPhaseSync = React.useCallback((next: LandingTransitionPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const setSnapshotFlag = React.useCallback((next: boolean) => {
    hasSnapshotRef.current = next;
    setHasSnapshot(next);
  }, []);

  const stopLoop = React.useCallback(() => {
    if (rafIdRef.current !== 0 && typeof window !== "undefined") {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = 0;
    }
    if (waitTimerRef.current !== null && typeof window !== "undefined") {
      window.clearTimeout(waitTimerRef.current);
      waitTimerRef.current = null;
    }
  }, []);

  const resetToIdle = React.useCallback(() => {
    stopLoop();
    const contentEl = contentRef.current;
    if (contentEl) {
      contentEl.style.clipPath = "";
      contentEl.dataset.transitionActive = "false";
    }
    if (snapshotHostRef.current) {
      snapshotHostRef.current.dataset.active = "false";
    }
    clearPageVisualSnapshot(snapshotScrollerRef.current);
    setSnapshotFlag(false);

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }

    originPathRef.current = null;
    targetPathRef.current = null;
    pendingHrefRef.current = null;
    if (phaseRef.current !== "idle") {
      setPhaseSync("idle");
    }
  }, [setPhaseSync, setSnapshotFlag, stopLoop]);

  const ensureCanvasAndGrid = React.useCallback((): TriangleGrid | null => {
    if (typeof window === "undefined") return null;
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const prev = lastViewportRef.current;

    if (!gridRef.current || prev.w !== width || prev.h !== height || prev.dpr !== dpr) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      gridRef.current = buildTriangleGrid(width, height);
      lastViewportRef.current = { w: width, h: height, dpr };
    }

    paletteRef.current = readTransitionPalette();
    return gridRef.current;
  }, []);

  // Stage 3: Open the live destination page directly over the frozen outgoing page via triangle clip-path
  const startDirectReveal = React.useCallback(
    (withClipReveal: boolean) => {
      stopLoop();
      if (typeof window === "undefined" || document.hidden || prefersReducedMotion()) {
        resetToIdle();
        return;
      }

      const grid = ensureCanvasAndGrid();
      const ctx = canvasRef.current?.getContext("2d");
      const contentEl = contentRef.current;
      if (!grid || !ctx) {
        resetToIdle();
        return;
      }

      if (withClipReveal && !window.location.hash) {
        window.scrollTo(0, 0);
      }

      const duration = withClipReveal ? REVEAL_DURATION_MS : POPSTATE_RING_DURATION_MS;
      let lastClipPath = "";

      setPhaseSync("revealing");
      const startMs = performance.now();

      const step = (nowMs: number) => {
        if (document.hidden) {
          resetToIdle();
          return;
        }

        const elapsedT = clamp01((nowMs - startMs) / duration);
        const shimmer = 1 - smoothstep(0.0, 0.22, elapsedT);
        const activeGrid = gridRef.current ?? grid;
        const activeCtx = canvasRef.current?.getContext("2d");

        if (withClipReveal && contentEl) {
          const nextClip = computeTriangleClipPath(activeGrid, elapsedT, window.scrollY || 0);
          if (nextClip !== lastClipPath) {
            contentEl.style.clipPath = nextClip;
            lastClipPath = nextClip;
          }
        }

        if (activeCtx) {
          drawTriangleRingOverlay(
            activeCtx,
            activeGrid,
            paletteRef.current,
            elapsedT,
            shimmer,
            nowMs / 1000
          );
        }

        if (elapsedT < 1) {
          rafIdRef.current = window.requestAnimationFrame(step);
        } else {
          rafIdRef.current = 0;
          resetToIdle();
        }
      };

      rafIdRef.current = window.requestAnimationFrame(step);
    },
    [ensureCanvasAndGrid, resetToIdle, setPhaseSync, stopLoop]
  );

  // Stage 2: Freeze outgoing page in snapshot backdrop (ZERO black screen!) and wait for next route render
  const startWaitingForNextPage = React.useCallback(
    (resolvedHref: string) => {
      stopLoop();
      pendingHrefRef.current = null;

      const contentEl = contentRef.current;
      const sourceRoot =
        contentEl?.querySelector<HTMLElement>(".landing-root") ??
        contentEl?.querySelector<HTMLElement>("main") ??
        contentEl;

      const captured = capturePageVisualSnapshot(sourceRoot ?? null, snapshotScrollerRef.current);
      setSnapshotFlag(captured);

      if (captured && contentEl) {
        // Flip snapshot visibility + closed clip-path atomically in the same synchronous tick (0-frame flash)
        if (snapshotHostRef.current) {
          snapshotHostRef.current.dataset.active = "true";
        }
        contentEl.dataset.transitionActive = "true";
        contentEl.style.clipPath = "polygon(50% 50%, 50% 50%, 50% 50%)";
      }

      setPhaseSync("waiting");

      // Keep the gentle warped wireframe grid softly pulsing over the outgoing page while Next.js renders
      const pulseWhileWaiting = (nowMs: number) => {
        if (phaseRef.current !== "waiting") return;
        if (document.hidden) {
          resetToIdle();
          return;
        }
        const activeGrid = gridRef.current;
        const activeCtx = canvasRef.current?.getContext("2d");
        if (activeGrid && activeCtx) {
          drawTriangleTransitionGrid(activeCtx, activeGrid, paletteRef.current, 1, nowMs / 1000);
        }
        rafIdRef.current = window.requestAnimationFrame(pulseWhileWaiting);
      };
      rafIdRef.current = window.requestAnimationFrame(pulseWhileWaiting);

      router.push(resolvedHref);

      // Safety fallback: never leave snapshot stuck if navigation aborts or stalls
      waitTimerRef.current = window.setTimeout(() => {
        if (phaseRef.current === "waiting") {
          startDirectReveal(hasSnapshotRef.current);
        }
      }, WAIT_TIMEOUT_MS);
    },
    [resetToIdle, router, setPhaseSync, setSnapshotFlag, startDirectReveal, stopLoop]
  );

  // Stage 1: Content asli stays 100% visible while warped wireframe grid gently blooms from center
  const navigateWithTransition = React.useCallback(
    (href: string) => {
      const decision = shouldAnimateLandingTransition(pathname, href);
      if (!decision.animate || prefersReducedMotion() || typeof document === "undefined" || document.hidden) {
        router.push(decision.resolvedHref || href);
        return;
      }

      if (
        (phaseRef.current === "grid" || phaseRef.current === "waiting") &&
        targetPathRef.current === decision.targetPath
      ) {
        return;
      }

      stopLoop();
      // If interrupting a reveal, clean up previous clip-path/snapshot first
      if (phaseRef.current === "revealing") {
        if (contentRef.current) contentRef.current.style.clipPath = "";
        clearPageVisualSnapshot(snapshotScrollerRef.current);
        setSnapshotFlag(false);
      }

      const grid = ensureCanvasAndGrid();
      const ctx = canvasRef.current?.getContext("2d");
      if (!grid || !ctx) {
        router.push(decision.resolvedHref);
        return;
      }

      // Start warming destination route immediately while wireframe grid blooms
      router.prefetch(decision.resolvedHref);

      originPathRef.current = normalizePathname(pathname);
      targetPathRef.current = decision.targetPath;
      pendingHrefRef.current = decision.resolvedHref;
      setPhaseSync("grid");

      const startMs = performance.now();

      const step = (nowMs: number) => {
        if (document.hidden) {
          const hrefToCommit = pendingHrefRef.current ?? decision.resolvedHref;
          resetToIdle();
          router.push(hrefToCommit);
          return;
        }

        const elapsedT = clamp01((nowMs - startMs) / GRID_DURATION_MS);
        const shimmer = smoothstep(0.0, 1.0, elapsedT);
        const activeGrid = gridRef.current ?? grid;
        const activeCtx = canvasRef.current?.getContext("2d");

        if (activeCtx) {
          drawTriangleTransitionGrid(
            activeCtx,
            activeGrid,
            paletteRef.current,
            shimmer,
            nowMs / 1000
          );
        }

        if (elapsedT < 1) {
          rafIdRef.current = window.requestAnimationFrame(step);
        } else {
          rafIdRef.current = 0;
          startWaitingForNextPage(decision.resolvedHref);
        }
      };

      rafIdRef.current = window.requestAnimationFrame(step);
    },
    [
      ensureCanvasAndGrid,
      pathname,
      resetToIdle,
      router,
      setPhaseSync,
      setSnapshotFlag,
      startWaitingForNextPage,
      stopLoop,
    ]
  );

  // When Next.js commits the new route:
  // - If waiting with snapshot -> wait 1 paint frame so new route renders cleanly, then open directly over old page
  // - If navigating via browser Back/Forward without click -> run pure non-black mosaic ring wave
  // - Never triggers on initial SSR/hydration load (0ms FCP/LCP overhead)
  useIsomorphicLayoutEffect(() => {
    const currentPath = normalizePathname(pathname);
    const prevPath = lastPathRef.current;
    if (currentPath === prevPath) return;

    lastPathRef.current = currentPath;

    if (phaseRef.current === "waiting") {
      const matchesTarget = !targetPathRef.current || currentPath === targetPathRef.current;
      const leftOrigin = originPathRef.current !== null && currentPath !== originPathRef.current;
      if (matchesTarget || leftOrigin) {
        const id = window.requestAnimationFrame(() => {
          if (phaseRef.current === "waiting") {
            startDirectReveal(hasSnapshotRef.current);
          }
        });
        return () => window.cancelAnimationFrame(id);
      }
      return;
    }

    if (isLandingRoute(prevPath) || isLandingRoute(currentPath)) {
      startDirectReveal(false);
    } else if (phaseRef.current !== "idle") {
      resetToIdle();
    }
  }, [pathname, resetToIdle, startDirectReveal]);

  // Warm-prefetch primary landing routes after window load + idle so initial TBT stays untouched
  React.useEffect(() => {
    const currentPath = normalizePathname(pathname);
    if (!isLandingRoute(currentPath) || typeof window === "undefined") return;

    let cancelled = false;
    let delayTimer: ReturnType<typeof setTimeout> | null = null;
    let idleId: number | null = null;

    const win = window as Window & {
      requestIdleCallback?: (cb: IdleRequestCallback, opts?: IdleRequestOptions) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    const prefetchRoutes = () => {
      if (cancelled) return;
      for (const route of PRIMARY_LANDING_PREFETCH_ROUTES) {
        if (route !== currentPath) {
          router.prefetch(route);
        }
      }
    };

    const scheduleAfterLoad = () => {
      if (cancelled) return;
      delayTimer = globalThis.setTimeout(() => {
        if (cancelled) return;
        if (typeof win.requestIdleCallback === "function") {
          idleId = win.requestIdleCallback(prefetchRoutes, { timeout: 3000 });
        } else {
          prefetchRoutes();
        }
      }, 2500);
    };

    if (document.readyState === "complete") {
      scheduleAfterLoad();
    } else {
      window.addEventListener("load", scheduleAfterLoad, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", scheduleAfterLoad);
      if (delayTimer !== null) globalThis.clearTimeout(delayTimer);
      if (idleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
      }
    };
  }, [pathname, router]);

  // Clean abort on tab backgrounding (battery & thermal hygiene)
  React.useEffect(() => {
    if (phase === "idle" || typeof document === "undefined") return;
    const handleVisibility = () => {
      if (!document.hidden) return;
      const pendingHref = pendingHrefRef.current;
      resetToIdle();
      if (pendingHref) {
        router.push(pendingHref);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [phase, resetToIdle, router]);

  React.useEffect(() => {
    return () => {
      stopLoop();
    };
  }, [stopLoop]);

  const handleLinkClick = React.useCallback<LandingTransitionContextValue["handleLinkClick"]>(
    (event, href) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const anchor = event.currentTarget;
      const targetAttr = anchor.getAttribute("target");
      if (targetAttr && targetAttr !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = hrefToString(href);
      const decision = shouldAnimateLandingTransition(pathname, rawHref);
      if (!decision.animate || prefersReducedMotion()) {
        return;
      }

      event.preventDefault();
      navigateWithTransition(decision.resolvedHref);
    },
    [navigateWithTransition, pathname]
  );

  const contextValue = React.useMemo<LandingTransitionContextValue>(
    () => ({
      phase,
      navigateWithTransition,
      handleLinkClick,
    }),
    [phase, navigateWithTransition, handleLinkClick]
  );

  const isClipActive = hasSnapshot && (phase === "waiting" || phase === "revealing");

  return (
    <LandingTransitionContext.Provider value={contextValue}>
      <div
        ref={contentRef}
        className="landing-transition-content"
        data-transition-active={isClipActive ? "true" : "false"}
      >
        {children}
      </div>
      <LandingTransitionOverlay
        phase={phase}
        hasSnapshot={hasSnapshot}
        snapshotHostRef={snapshotHostRef}
        snapshotScrollerRef={snapshotScrollerRef}
        canvasRef={canvasRef}
      />
    </LandingTransitionContext.Provider>
  );
}

export function useLandingTransition(): LandingTransitionContextValue | null {
  return React.useContext(LandingTransitionContext);
}

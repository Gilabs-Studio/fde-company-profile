"use client";

import * as React from "react";
import type {
  HeroScrollRefs,
  LandingHeaderSurface,
  LandingHeroSequenceState,
} from "../types/landing.types";
import {
  buildTriangleGrid,
  clamp01,
  computeHeroTimeline,
  computeRevealStretch,
  computeTriangleClipPath,
  drawTriangleRingOverlay,
  type TriangleGrid,
  type TrianglePalette,
} from "../utils/triangleReveal.utils";

export type { HeroScrollRefs, LandingHeaderSurface, LandingHeroSequenceState };

const DEFAULT_PALETTE: TrianglePalette = {
  white: "white",
  silver: "silver",
  charcoal: "dimgray",
  red: "red",
  green: "lime",
  blue: "blue",
};

function readTrianglePalette(el: HTMLElement | null): TrianglePalette {
  if (!el || typeof window === "undefined") return DEFAULT_PALETTE;
  const styles = window.getComputedStyle(el);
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

function isHeaderOverLightZone(
  boxRect: DOMRect,
  lightSections: HTMLElement[]
): boolean {
  const headerProbeY = 72;
  if (boxRect.top <= headerProbeY && boxRect.bottom > headerProbeY) {
    return true;
  }
  for (let i = 0; i < lightSections.length; i++) {
    const rect = lightSections[i].getBoundingClientRect();
    if (rect.top <= headerProbeY && rect.bottom > headerProbeY) {
      return true;
    }
  }
  return false;
}

export function useLandingHeroSequence(): LandingHeroSequenceState {
  const shellRef = React.useRef<HTMLDivElement | null>(null);
  const stickyStageRef = React.useRef<HTMLDivElement | null>(null);
  const pinZoneRef = React.useRef<HTMLDivElement | null>(null);
  const showcaseBoxRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const heroInitialRef = React.useRef<HTMLDivElement | null>(null);
  const cueRef = React.useRef<HTMLButtonElement | null>(null);
  const desc0Ref = React.useRef<HTMLParagraphElement | null>(null);

  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [headerSurface, setHeaderSurface] = React.useState<LandingHeaderSurface>("hero");
  const [heroActive, setHeroActive] = React.useState(true);
  const [showcaseInteractive, setShowcaseInteractive] = React.useState(false);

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
    const shell = shellRef.current;
    const stickyStage = stickyStageRef.current;
    const pinZone = pinZoneRef.current;
    const showcaseBox = showcaseBoxRef.current;
    const canvas = canvasRef.current;

    if (!shell || !stickyStage || !pinZone || !showcaseBox) {
      return;
    }

    if (reducedMotion) {
      showcaseBox.style.clipPath = "none";
      showcaseBox.style.visibility = "visible";
      showcaseBox.style.pointerEvents = "auto";
      showcaseBox.style.setProperty("--reveal-stretch", "0");
      setShowcaseInteractive(true);
      setHeroActive(true);

      const lightSections = Array.from(
        document.querySelectorAll<HTMLElement>('[data-light-section="true"]')
      );
      let reducedRafId = 0;

      const handleReducedScroll = () => {
        reducedRafId = 0;
        const y = window.scrollY;
        if (y <= 24) {
          setHeaderSurface("hero");
        } else if (isHeaderOverLightZone(showcaseBox.getBoundingClientRect(), lightSections)) {
          setHeaderSurface("light");
        } else {
          setHeaderSurface("dark");
        }
      };

      const scheduleReducedScroll = () => {
        if (reducedRafId === 0) {
          reducedRafId = window.requestAnimationFrame(handleReducedScroll);
        }
      };

      handleReducedScroll();
      window.addEventListener("scroll", scheduleReducedScroll, { passive: true });
      return () => {
        window.removeEventListener("scroll", scheduleReducedScroll);
        if (reducedRafId !== 0) window.cancelAnimationFrame(reducedRafId);
      };
    }

    let grid: TriangleGrid | null = null;
    let palette: TrianglePalette = DEFAULT_PALETTE;
    let lightSections: HTMLElement[] = [];
    let cachedStickyTravel = 1;
    let lastClipPath = "";
    let lastHeaderSurface: LandingHeaderSurface = "hero";
    let lastHeroActive = true;
    let lastShowcaseInteractive = false;
    let rafId = 0;
    let ambientActive = false;
    let isShellVisible = true;
    let isTabHidden = typeof document !== "undefined" ? document.hidden : false;
    let currentRevealProgress = 0;
    let currentShimmer = 0;
    let isInitialized = false;
    let idleHandle: number | null = null;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;

    const win = window as Window & {
      requestIdleCallback?: (cb: IdleRequestCallback, opts?: IdleRequestOptions) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    const clearIdleInit = () => {
      if (idleHandle !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleHandle);
        idleHandle = null;
      }
      if (idleTimer !== null) {
        globalThis.clearTimeout(idleTimer);
        idleTimer = null;
      }
    };

    const syncCanvasSize = () => {
      clearIdleInit();
      isInitialized = true;
      cachedStickyTravel = Math.max(1, pinZone.offsetHeight - showcaseBox.offsetHeight);
      lightSections = Array.from(
        document.querySelectorAll<HTMLElement>('[data-light-section="true"]')
      );
      if (!canvas) return;
      const width = Math.max(1, stickyStage.clientWidth || window.innerWidth);
      const height = Math.max(1, stickyStage.clientHeight || window.innerHeight);
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      grid = buildTriangleGrid(width, height);
      palette = readTrianglePalette(shell);
      lastClipPath = "";
    };

    const ensureInitialized = () => {
      if (!isInitialized) {
        syncCanvasSize();
      }
    };

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        if (!isInitialized && window.scrollY <= 4) return;
        syncCanvasSize();
        scheduleFrame();
      });
      resizeObserver.observe(stickyStage);
      resizeObserver.observe(pinZone);
    }

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.target === shell) {
              isShellVisible = entry.isIntersecting;
              if (isShellVisible && !isTabHidden && (isInitialized || window.scrollY > 4)) {
                scheduleFrame();
              }
            }
          }
        },
        { threshold: 0 }
      );
      intersectionObserver.observe(shell);
    }

    const applyFrame = (nowMs: number) => {
      rafId = 0;
      if (isTabHidden) return;
      ensureInitialized();
      if (!grid) return;

      // READ PHASE: batch all layout reads BEFORE any DOM writes (prevents forced synchronous layout)
      const shellRect = shell.getBoundingClientRect();
      const pinZoneRect = pinZone.getBoundingClientRect();
      const showcaseBoxRect = showcaseBox.getBoundingClientRect();

      const totalTravelBeforePin = Math.max(1, pinZoneRect.top - shellRect.top);
      const heroDescProgress = clamp01(
        (totalTravelBeforePin - pinZoneRect.top) / totalTravelBeforePin
      );

      const revealProgress =
        pinZoneRect.top <= 0 ? clamp01((-pinZoneRect.top) / cachedStickyTravel) : 0;

      const overLightZone =
        revealProgress >= 0.88 && isHeaderOverLightZone(showcaseBoxRect, lightSections);

      currentRevealProgress = revealProgress;

      const timeline = computeHeroTimeline(heroDescProgress, revealProgress);
      currentShimmer = timeline.preRevealShimmer;

      // WRITE PHASE: all style/canvas mutations happen strictly after reads
      if (isShellVisible) {
        stickyStage.style.setProperty("--hero-video-scale", timeline.videoScale.toFixed(4));

        if (heroInitialRef.current) {
          heroInitialRef.current.style.setProperty("--hero-exit-y", `${timeline.heroExitY.toFixed(1)}px`);
          heroInitialRef.current.style.setProperty(
            "--hero-exit-opacity",
            timeline.heroExitOpacity.toFixed(3)
          );
          heroInitialRef.current.style.setProperty(
            "--hero-exit-blur",
            `${timeline.heroExitBlurPx.toFixed(2)}px`
          );
          heroInitialRef.current.dataset.hidden = timeline.heroHidden ? "true" : "false";
        }

        if (cueRef.current) {
          cueRef.current.style.setProperty("--hero-cue-opacity", timeline.cueOpacity.toFixed(3));
          cueRef.current.dataset.hidden = timeline.cueHidden ? "true" : "false";
        }

        const descEl = desc0Ref.current;
        const descState = timeline.descriptions[0];
        if (descEl && descState) {
          descEl.style.setProperty("--desc-opacity", descState.opacity.toFixed(3));
          descEl.style.setProperty("--desc-blur", `${descState.blurPx.toFixed(2)}px`);
          descEl.style.setProperty("--desc-scale", descState.scale.toFixed(4));
        }

        // Showcase visibility, simple stretching, & triangle mosaic clip-path
        const stretch = computeRevealStretch(revealProgress);
        showcaseBox.style.setProperty("--reveal-stretch", stretch.toFixed(4));

        if (revealProgress <= 0.002) {
          showcaseBox.style.visibility = "hidden";
          showcaseBox.style.pointerEvents = "none";
          if (lastClipPath !== "hidden") {
            showcaseBox.style.clipPath = "polygon(50% 50%, 50% 50%, 50% 50%)";
            lastClipPath = "hidden";
          }
        } else {
          showcaseBox.style.visibility = "visible";
          showcaseBox.style.pointerEvents = revealProgress >= 0.9 ? "auto" : "none";
          const nextClip = computeTriangleClipPath(grid, revealProgress);
          if (nextClip !== lastClipPath) {
            showcaseBox.style.clipPath = nextClip;
            lastClipPath = nextClip;
          }
        }

        // Draw animated triangle mosaic & RGB chromatic ring on canvas
        if (canvas) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            drawTriangleRingOverlay(
              ctx,
              grid,
              palette,
              revealProgress,
              timeline.preRevealShimmer,
              nowMs / 1000
            );
          }
        }
      }

      // Synchronize lightweight discrete UI states only on threshold changes
      const nextHeroActive = heroDescProgress < 0.16 && isShellVisible;
      if (nextHeroActive !== lastHeroActive) {
        lastHeroActive = nextHeroActive;
        setHeroActive(nextHeroActive);
      }

      const nextInteractive = revealProgress >= 0.9;
      if (nextInteractive !== lastShowcaseInteractive) {
        lastShowcaseInteractive = nextInteractive;
        setShowcaseInteractive(nextInteractive);
      }

      let nextSurface: LandingHeaderSurface = "hero";
      if (revealProgress < 0.88) {
        nextSurface = "hero";
      } else if (overLightZone) {
        nextSurface = "light";
      } else {
        nextSurface = "dark";
      }

      if (nextSurface !== lastHeaderSurface) {
        lastHeaderSurface = nextSurface;
        setHeaderSurface(nextSurface);
      }

      // Continue subtle shimmer/glitch animation loop ONLY while actively in triangle zone, visible & foreground tab
      const needsAmbientLoop =
        !isTabHidden &&
        isShellVisible &&
        ((currentShimmer > 0.02 && currentRevealProgress < 0.995) ||
          (currentRevealProgress > 0.002 && currentRevealProgress < 0.995));

      ambientActive = needsAmbientLoop;
      if (ambientActive) {
        rafId = window.requestAnimationFrame(applyFrame);
      }
    };

    const scheduleFrame = () => {
      if (rafId !== 0 || isTabHidden) return;
      rafId = window.requestAnimationFrame(applyFrame);
    };

    const onScrollOrResize = () => {
      ensureInitialized();
      scheduleFrame();
    };

    const onVisibilityChange = () => {
      isTabHidden = document.hidden;
      if (isTabHidden) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (isShellVisible && (isInitialized || window.scrollY > 4)) {
        scheduleFrame();
      }
    };

    if (window.scrollY > 4) {
      ensureInitialized();
      scheduleFrame();
    } else {
      showcaseBox.style.visibility = "hidden";
      showcaseBox.style.pointerEvents = "none";
      if (typeof win.requestIdleCallback === "function") {
        idleHandle = win.requestIdleCallback(() => {
          idleHandle = null;
          ensureInitialized();
        }, { timeout: 1200 });
      } else {
        idleTimer = globalThis.setTimeout(() => {
          idleTimer = null;
          ensureInitialized();
        }, 150);
      }
    }

    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", syncCanvasSize, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      clearIdleInit();
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", syncCanvasSize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
    };
  }, [reducedMotion]);

  const scrollToStoryStart = React.useCallback(() => {
    const stickyStage = stickyStageRef.current;
    const stageH = stickyStage?.clientHeight || window.innerHeight;
    window.scrollTo({
      top: Math.round(stageH * 0.55),
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }, [reducedMotion]);

  return {
    refs: {
      shellRef,
      stickyStageRef,
      pinZoneRef,
      showcaseBoxRef,
      canvasRef,
      heroInitialRef,
      cueRef,
      desc0Ref,
    },
    headerSurface,
    reducedMotion,
    heroActive,
    showcaseInteractive,
    scrollToStoryStart,
  };
}

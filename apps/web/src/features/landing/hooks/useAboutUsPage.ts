"use client";

import * as React from "react";
import type { AboutUsPageState, LandingHeaderSurface } from "../types/landing.types";
import { ABOUT_US_CONTENT } from "../utils/aboutUs.data";
import { clamp01 } from "../utils/triangleReveal.utils";

const EXPAND_END = 0.24;

interface BeatWindow {
  inStart: number;
  inEnd: number;
  outStart: number;
  outEnd: number;
  holdAtEnd?: boolean;
}

const BEAT_WINDOWS: ReadonlyArray<BeatWindow> = [
  { inStart: 0.24, inEnd: 0.32, outStart: 0.43, outEnd: 0.5 },
  { inStart: 0.5, inEnd: 0.58, outStart: 0.69, outEnd: 0.76 },
  { inStart: 0.76, inEnd: 0.84, outStart: 1.0, outEnd: 1.0, holdAtEnd: true },
];

function easeOutCubic(t: number): number {
  const clamped = clamp01(t);
  return 1 - Math.pow(1 - clamped, 3);
}

function computeBeatVisual(p: number, win: BeatWindow) {
  if (p < win.inStart) {
    return { opacity: 0, y: 24, blur: 6 };
  }
  if (p <= win.inEnd) {
    const t = easeOutCubic((p - win.inStart) / Math.max(0.001, win.inEnd - win.inStart));
    return {
      opacity: t,
      y: (1 - t) * 24,
      blur: (1 - t) * 6,
    };
  }
  if (win.holdAtEnd || p <= win.outStart) {
    return { opacity: 1, y: 0, blur: 0 };
  }
  if (p <= win.outEnd) {
    const t = clamp01((p - win.outStart) / Math.max(0.001, win.outEnd - win.outStart));
    return {
      opacity: 1 - t,
      y: -t * 24,
      blur: t * 6,
    };
  }
  return { opacity: 0, y: -24, blur: 6 };
}

/**
 * Coordinates the `/about-us` adaptive header surface and scroll-driven story sequence:
 * framed hero image expands cleanly to full-window background, followed by 3 sequential
 * fade-in / fade-out story beats.
 */
export function useAboutUsPage(): AboutUsPageState {
  const storyTrackRef = React.useRef<HTMLDivElement | null>(null);
  const storyFrameRef = React.useRef<HTMLDivElement | null>(null);
  const storyImgWrapRef = React.useRef<HTMLDivElement | null>(null);
  const storyScrimRef = React.useRef<HTMLDivElement | null>(null);
  const beatRefs = React.useRef<Array<HTMLElement | null>>([]);
  const beatCallbackRefs = React.useRef<Array<(el: HTMLElement | null) => void>>([]);

  const headerSurface: LandingHeaderSurface = "hero";
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [activeBeatIndex, setActiveBeatIndex] = React.useState(0);

  const setBeatRef = React.useCallback((index: number) => {
    let cb = beatCallbackRefs.current[index];
    if (!cb) {
      cb = (el: HTMLElement | null) => {
        beatRefs.current[index] = el;
      };
      beatCallbackRefs.current[index] = cb;
    }
    return cb;
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    let rafId = 0;

    const resetExpandedVars = () => {
      const frame = storyFrameRef.current;
      const imgWrap = storyImgWrapRef.current;
      const scrim = storyScrimRef.current;
      if (frame) {
        frame.style.removeProperty("--about-inset-x");
        frame.style.removeProperty("--about-inset-y");
        frame.style.removeProperty("--about-radius");
      }
      if (imgWrap) {
        imgWrap.style.removeProperty("--about-img-scale");
      }
      if (scrim) {
        scrim.style.removeProperty("--about-scrim-opacity");
      }
      for (const el of beatRefs.current) {
        if (!el) continue;
        el.style.removeProperty("--beat-opacity");
        el.style.removeProperty("--beat-y");
        el.style.removeProperty("--beat-blur");
      }
    };

    const update = () => {
      rafId = 0;

      if (reducedMotion) {
        resetExpandedVars();
        setActiveBeatIndex((prev) => (prev === 0 ? prev : 0));
        return;
      }

      const track = storyTrackRef.current;
      const frame = storyFrameRef.current;
      const imgWrap = storyImgWrapRef.current;
      const scrim = storyScrimRef.current;
      if (!track || !frame || !imgWrap || !scrim) return;

      const rect = track.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const vw = window.innerWidth || 1280;
      const scrollable = Math.max(1, track.offsetHeight - vh);
      const p = clamp01(-rect.top / scrollable);

      const expandT = easeOutCubic(p / EXPAND_END);
      const baseInsetX =
        vw >= 1024 ? Math.max(4, ((vw - Math.min(1184, vw - 96)) / (2 * vw)) * 100) : 5;
      const insetX = baseInsetX * (1 - expandT);
      const insetY = 8 * (1 - expandT);
      const radius = 16 * (1 - expandT);
      const imgScale = 1.07 - 0.07 * expandT;
      const scrimOpacity = 0.16 + 0.72 * expandT;

      frame.style.setProperty("--about-inset-x", `${insetX.toFixed(2)}%`);
      frame.style.setProperty("--about-inset-y", `${insetY.toFixed(2)}%`);
      frame.style.setProperty("--about-radius", `${radius.toFixed(2)}px`);
      imgWrap.style.setProperty("--about-img-scale", imgScale.toFixed(4));
      scrim.style.setProperty("--about-scrim-opacity", scrimOpacity.toFixed(3));

      let bestIdx = 0;
      let bestOpacity = -1;

      for (let i = 0; i < ABOUT_US_CONTENT.storyBeats.length; i++) {
        const win = BEAT_WINDOWS[i];
        const beatEl = beatRefs.current[i];
        const vis = computeBeatVisual(p, win);

        if (vis.opacity > bestOpacity) {
          bestOpacity = vis.opacity;
          bestIdx = i;
        }

        if (beatEl) {
          beatEl.style.setProperty("--beat-opacity", vis.opacity.toFixed(3));
          beatEl.style.setProperty("--beat-y", `${vis.y.toFixed(2)}px`);
          beatEl.style.setProperty("--beat-blur", `${vis.blur.toFixed(2)}px`);
        }
      }

      const resolvedActive = bestOpacity > 0.5 ? bestIdx : -1;
      setActiveBeatIndex((prev) => (prev === resolvedActive ? prev : resolvedActive));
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
  }, [reducedMotion]);

  return {
    storyTrackRef,
    storyFrameRef,
    storyImgWrapRef,
    storyScrimRef,
    setBeatRef,
    headerSurface,
    reducedMotion,
    activeBeatIndex,
  };
}

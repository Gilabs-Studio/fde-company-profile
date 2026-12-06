"use client";

import * as React from "react";
import type { LandingWorkShowcaseState } from "../types/landing.types";
import { clamp01 } from "../utils/triangleReveal.utils";

const DESKTOP_MIN_WIDTH = 1024;
const CLICK_SCROLL_LOCK_MS = 650;
const THUMBNAIL_HOLD_MS = 1100;
const ORBIT_OMEGA = 7.6;
const ORBIT_ZETA = 0.86;
const ORBIT_SPIN_SPEED = 0.36; // rad/s (~17.5s per full 360° revolution behind the main card)
const INITIAL_SPIN_RAD = -0.42; // Diagonal initial orbit angle matching reference aesthetic

/**
 * Scroll-driven + continuous 360° background orbit controller for the "Hasil Pekerjaan" section.
 * Keeps the active showcase card crisp and centered while remaining cards continuously revolve behind it.
 */
export function useLandingWorkShowcase(itemCount: number): LandingWorkShowcaseState {
  const trackRef = React.useRef<HTMLDivElement | null>(null);
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const orbitItemRefs = React.useRef<Array<HTMLDivElement | null>>([]);
  const refCallbacksRef = React.useRef<Array<(el: HTMLDivElement | null) => void>>([]);
  const orbitStateRef = React.useRef({
    pos: 0,
    vel: 0,
    target: 0,
    spin: INITIAL_SPIN_RAD,
  });
  const wakeOrbitRef = React.useRef<(() => void) | null>(null);
  const scrollLockUntilRef = React.useRef(0);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  const videoRefs = React.useRef<Array<HTMLVideoElement | null>>([]);
  const videoRefCallbacksRef = React.useRef<Array<(el: HTMLVideoElement | null) => void>>([]);
  const activeIndexRef = React.useRef(0);
  const goToRef = React.useRef<(index: number, behavior: ScrollBehavior) => void>(() => {});
  const [stageInView, setStageInView] = React.useState(false);
  const [tabHidden, setTabHidden] = React.useState(false);

  const setOrbitItemRef = React.useCallback((index: number) => {
    let cb = refCallbacksRef.current[index];
    if (!cb) {
      cb = (el: HTMLDivElement | null) => {
        orbitItemRefs.current[index] = el;
      };
      refCallbacksRef.current[index] = cb;
    }
    return cb;
  }, []);

  const setVideoRef = React.useCallback((index: number) => {
    let cb = videoRefCallbacksRef.current[index];
    if (!cb) {
      cb = (el: HTMLVideoElement | null) => {
        videoRefs.current[index] = el;
      };
      videoRefCallbacksRef.current[index] = cb;
    }
    return cb;
  }, []);

  React.useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  // Track whether the showcase stage is meaningfully visible (gates network + playback)
  React.useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof window === "undefined") return;
    if (typeof IntersectionObserver === "undefined") {
      setStageInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) setStageInView(entry.isIntersecting);
      },
      { threshold: 0.1, rootMargin: "100px 0px" }
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  // Sequential video playback: only the active card's video loads & plays; ended -> next category
  React.useEffect(() => {
    if (typeof window === "undefined" || itemCount <= 0) return;

    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    const lowData =
      connection?.saveData === true ||
      connection?.effectiveType === "slow-2g" ||
      connection?.effectiveType === "2g";
    const canPlay = !reducedMotion && !lowData && stageInView && !tabHidden;

    const attachSource = (video: HTMLVideoElement, preload: "none" | "metadata" | "auto") => {
      const url = video.dataset.src;
      if (url && !video.getAttribute("src")) {
        video.preload = preload;
        video.src = url;
      }
    };

    const stop = (video: HTMLVideoElement) => {
      video.pause();
      if (video.dataset.playing === "true") {
        video.dataset.playing = "false";
        if (video.currentTime > 0) video.currentTime = 0;
      }
    };

    const cleanups: Array<() => void> = [];

    for (let i = 0; i < itemCount; i++) {
      const video = videoRefs.current[i];
      if (!video) continue;

      if (i !== activeIndex) {
        stop(video);
        continue;
      }
      if (!canPlay) {
        video.pause();
        continue;
      }

      const onPlaying = () => {
        video.dataset.playing = "true";
        const nextVideo = videoRefs.current[(i + 1) % itemCount];
        if (nextVideo && nextVideo !== video) attachSource(nextVideo, "metadata");
      };
      const onEnded = () => {
        if (activeIndexRef.current !== i) return;
        const next = (i + 1) % itemCount;
        goToRef.current(next, next === 0 ? "auto" : "smooth");
      };
      video.addEventListener("playing", onPlaying, { once: true });
      video.addEventListener("ended", onEnded, { once: true });
      cleanups.push(() => {
        video.removeEventListener("playing", onPlaying);
        video.removeEventListener("ended", onEnded);
      });

      // Thumbnail (image) stays visible first while the video buffers behind it,
      // then the video starts and crossfades in on the `playing` event.
      attachSource(video, "auto");
      const startTimer = window.setTimeout(() => {
        if (video.ended) video.currentTime = 0;
        if (typeof video.play === "function") {
          const attempt = video.play();
          if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
        }
      }, THUMBNAIL_HOLD_MS);
      cleanups.push(() => window.clearTimeout(startTimer));
    }

    return () => cleanups.forEach((fn) => fn());
  }, [activeIndex, itemCount, reducedMotion, stageInView, tabHidden]);

  // Pause when the tab is hidden, resume when visible again
  React.useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisibility = () => setTabHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Advance orbit target along the shortest modular arc whenever activeIndex changes
  React.useEffect(() => {
    if (itemCount <= 0) return;
    const s = orbitStateRef.current;
    const currentMod = ((s.target % itemCount) + itemCount) % itemCount;
    let delta = activeIndex - currentMod;
    if (delta > itemCount / 2) delta -= itemCount;
    if (delta < -itemCount / 2) delta += itemCount;
    s.target += delta;
    if (reducedMotion) {
      s.pos = s.target;
      s.vel = 0;
    }
    wakeOrbitRef.current?.();
  }, [activeIndex, itemCount, reducedMotion]);

  // Continuous 360° background orbital revolution + spring-driven item transitions
  React.useEffect(() => {
    if (typeof window === "undefined" || itemCount <= 0) return;

    if (reducedMotion) {
      for (let i = 0; i < itemCount; i++) {
        const el = orbitItemRefs.current[i];
        if (!el) continue;
        el.style.transform = "";
        el.style.filter = "";
        el.style.zIndex = "";
      }
      wakeOrbitRef.current = null;
      return;
    }

    let rafId = 0;
    let lastTime = 0;
    let inViewport = typeof IntersectionObserver === "undefined";

    const applyOrbitLayout = (pos: number, spin: number, settled: boolean) => {
      const stageWidth = stageRef.current?.clientWidth || 640;
      const cardWidth = Math.min(608, Math.max(264, stageWidth * 0.85));
      const cardHeight = (cardWidth * 9) / 16;
      const orbitRx = cardWidth * 0.49;
      const orbitRy = cardHeight * 0.58;
      const isDesktop = window.innerWidth >= DESKTOP_MIN_WIDTH;
      const cosSpin = Math.cos(spin);
      const sinSpin = Math.sin(spin);

      for (let i = 0; i < itemCount; i++) {
        const el = orbitItemRefs.current[i];
        if (!el) continue;

        const theta = ((i - pos) * 2 * Math.PI) / itemCount;
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        const depth01 = (cosT + 1) / 2;

        if (settled && depth01 > 0.999) {
          el.style.transform = "translate3d(0px, 0px, 0px) scale(1)";
          el.style.filter = "none";
          el.style.zIndex = "100";
          continue;
        }

        const scale = 0.26 + 0.74 * Math.pow(depth01, 1.05);
        const halfScaledCardW = cardWidth * 0.5 * scale;
        const maxCenterAbsX = Math.max(
          0,
          (isDesktop ? stageWidth * 0.5 + 24 : window.innerWidth * 0.5 - 8) -
            halfScaledCardW
        );

        const rawX = sinT * orbitRx * cosSpin;
        const x = Math.max(-maxCenterAbsX, Math.min(maxCenterAbsX, rawX));
        const y = sinT * orbitRy * sinSpin;

        const blurPx = (1 - depth01) * 4.8;
        const brightness = 0.88 + 0.12 * depth01;
        const zIndex = Math.round(10 + depth01 * 90);

        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0px) scale(${scale.toFixed(4)})`;
        el.style.filter =
          blurPx < 0.08
            ? "none"
            : `blur(${blurPx.toFixed(2)}px) brightness(${brightness.toFixed(3)})`;
        el.style.zIndex = String(zIndex);
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      const s = orbitStateRef.current;
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000 || 1 / 60));
      lastTime = now;

      s.spin = (s.spin + ORBIT_SPIN_SPEED * dt) % (Math.PI * 2);

      const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
      const h = dt / steps;
      for (let stepIdx = 0; stepIdx < steps; stepIdx++) {
        s.vel +=
          (ORBIT_OMEGA * ORBIT_OMEGA * (s.target - s.pos) -
            2 * ORBIT_ZETA * ORBIT_OMEGA * s.vel) *
          h;
        s.pos += s.vel * h;
      }

      const settled =
        Math.abs(s.target - s.pos) < 0.0008 && Math.abs(s.vel) < 0.008;
      if (settled) {
        s.pos = s.target;
        s.vel = 0;
      }

      applyOrbitLayout(s.pos, s.spin, settled);

      if (inViewport && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (rafId !== 0 || !inViewport || document.hidden) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };
    wakeOrbitRef.current = wake;

    // Initial placement; start continuous orbit only if stage is in view or IO is unavailable
    applyOrbitLayout(orbitStateRef.current.pos, orbitStateRef.current.spin, true);
    if (inViewport) {
      wake();
    }

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined" && trackRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          inViewport = entry.isIntersecting;
          if (inViewport) {
            wake();
          } else if (rafId !== 0) {
            window.cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { rootMargin: "200px 0px" }
      );
      observer.observe(trackRef.current);
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        wake();
      }
    };

    const onResize = () => {
      const s = orbitStateRef.current;
      applyOrbitLayout(s.pos, s.spin, s.pos === s.target && s.vel === 0);
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("resize", onResize);
      wakeOrbitRef.current = null;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [itemCount, reducedMotion]);

  // Scroll-progress & desktop active-item sync
  React.useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof window === "undefined" || itemCount <= 0) return;

    if (reducedMotion) {
      track.style.setProperty("--work-scroll-progress", "0.5");
      return;
    }

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const isDesktop = window.innerWidth >= DESKTOP_MIN_WIDTH;
      const rect = track.getBoundingClientRect();

      if (!isDesktop) {
        const vh = window.innerHeight || 1;
        const progress = clamp01((vh - rect.top) / (vh + rect.height));
        track.style.setProperty("--work-scroll-progress", progress.toFixed(4));
        return;
      }

      const maxTravel = Math.max(1, track.offsetHeight - window.innerHeight);
      const progress = clamp01(-rect.top / maxTravel);
      track.style.setProperty("--work-scroll-progress", progress.toFixed(4));

      if (Date.now() < scrollLockUntilRef.current) return;

      const nextIndex = Math.min(
        itemCount - 1,
        Math.max(0, Math.floor(progress * itemCount * 0.9999))
      );
      setActiveIndex((prev) => (prev === nextIndex ? prev : nextIndex));
    };

    const schedule = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [itemCount, reducedMotion]);

  const goTo = React.useCallback(
    (index: number, behavior: ScrollBehavior) => {
      if (itemCount <= 0) return;
      const clamped = Math.min(itemCount - 1, Math.max(0, index));
      setActiveIndex(clamped);

      const track = trackRef.current;
      if (
        !track ||
        typeof window === "undefined" ||
        reducedMotion ||
        window.innerWidth < DESKTOP_MIN_WIDTH
      ) {
        return;
      }

      const maxTravel = Math.max(0, track.offsetHeight - window.innerHeight);
      if (maxTravel <= 0) return;

      const trackTop = window.scrollY + track.getBoundingClientRect().top;
      const targetProgress = (clamped + 0.35) / itemCount;
      const targetScrollY = Math.round(trackTop + targetProgress * maxTravel);

      scrollLockUntilRef.current = Date.now() + CLICK_SCROLL_LOCK_MS;
      window.scrollTo({ top: targetScrollY, behavior });
    },
    [itemCount, reducedMotion]
  );

  React.useEffect(() => {
    goToRef.current = goTo;
  }, [goTo]);

  const selectItem = React.useCallback((index: number) => goTo(index, "smooth"), [goTo]);

  return {
    trackRef,
    stageRef,
    setOrbitItemRef,
    setVideoRef,
    activeIndex,
    reducedMotion,
    selectItem,
  };
}

"use client";

import * as React from "react";
import type {
  IndustryMediaSlotState,
  IndustryMediaStage,
  IndustryPageState,
  IndustrySlug,
  LandingHeaderSurface,
} from "../types/landing.types";
import { setupFaqCurtainParallaxFallback } from "../utils/faqParallaxFallback.utils";
import { getIndustryDetail } from "../utils/industries.data";
import { clamp01 } from "../utils/triangleReveal.utils";

const HEADER_PROBE_Y = 72;

type CountField = "countA" | "countB" | "countC";

interface ActiveCountTween {
  slotIndex: number;
  field: CountField;
  startTime: number;
  duration: number;
}

function createSlotState(settled: boolean): IndustryMediaSlotState {
  return settled
    ? { stage: 5, caseIndex: 0, countA: 1, countB: 1, countC: 1 }
    : { stage: 0, caseIndex: 0, countA: 0, countB: 0, countC: 0 };
}

function createInitialSlots(count: number, settled: boolean): IndustryMediaSlotState[] {
  return Array.from({ length: count }, () => createSlotState(settled));
}

function easeOutCubic(t: number): number {
  const clamped = clamp01(t);
  return 1 - Math.pow(1 - clamped, 3);
}

/**
 * Coordinates the `/industry` and `/industry/[slug]` per-image in-view stepped choreography
 * (empty photo -> container -> sequential counting numbers -> anchor dot/pin -> status & auto-cycle),
 * adaptive header surface, FAQ accordion, other-industry marquee hover state, and scroll fallbacks.
 */
export function useIndustryDetail(industryId: IndustrySlug): IndustryPageState {
  const scenarioCaseCounts = React.useMemo(
    () => getIndustryDetail(industryId).scenarios.map((scenario) => scenario.cases.length),
    [industryId]
  );
  const slotCount = 1 + scenarioCaseCounts.length;

  const lightSectionRef = React.useRef<HTMLElement | null>(null);
  const mediaRefs = React.useRef<Array<HTMLDivElement | null>>([]);
  const mediaCallbackRefs = React.useRef<Array<(el: HTMLDivElement | null) => void>>([]);
  const slotTimersRef = React.useRef<Map<number, number[]>>(new Map());
  const activeCountsRef = React.useRef<Map<string, ActiveCountTween>>(new Map());
  const countRafRef = React.useRef<number>(0);
  const inViewRef = React.useRef<boolean[]>([]);
  const tabHiddenRef = React.useRef(false);

  const [headerSurface, setHeaderSurface] = React.useState<LandingHeaderSurface>("hero");
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [mediaSlots, setMediaSlots] = React.useState<IndustryMediaSlotState[]>(() =>
    createInitialSlots(slotCount, false)
  );
  const mediaSlotsRef = React.useRef<IndustryMediaSlotState[]>(mediaSlots);
  mediaSlotsRef.current = mediaSlots;

  const [openFaqIndex, setOpenFaqIndex] = React.useState<number | null>(null);
  const [hoveredOtherIndustry, setHoveredOtherIndustry] = React.useState<IndustrySlug | null>(null);

  const setMediaRef = React.useCallback((slotIndex: number) => {
    let cb = mediaCallbackRefs.current[slotIndex];
    if (!cb) {
      cb = (el: HTMLDivElement | null) => {
        mediaRefs.current[slotIndex] = el;
      };
      mediaCallbackRefs.current[slotIndex] = cb;
    }
    return cb;
  }, []);

  const clearSlotTimers = React.useCallback((slotIndex: number) => {
    const timers = slotTimersRef.current.get(slotIndex);
    if (timers) {
      for (const id of timers) {
        window.clearTimeout(id);
      }
      slotTimersRef.current.delete(slotIndex);
    }
    for (const key of Array.from(activeCountsRef.current.keys())) {
      if (key.startsWith(`${slotIndex}:`)) {
        activeCountsRef.current.delete(key);
      }
    }
  }, []);

  const clearAllChoreography = React.useCallback(() => {
    for (const timers of slotTimersRef.current.values()) {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    }
    slotTimersRef.current.clear();
    activeCountsRef.current.clear();
    if (countRafRef.current !== 0 && typeof window !== "undefined") {
      window.cancelAnimationFrame(countRafRef.current);
      countRafRef.current = 0;
    }
  }, []);

  const stepCountTweens = React.useCallback(() => {
    countRafRef.current = 0;
    if (activeCountsRef.current.size === 0) return;

    const now = Date.now();
    const updates = new Map<number, Partial<IndustryMediaSlotState>>();

    for (const [key, tween] of activeCountsRef.current.entries()) {
      const elapsed = Math.max(0, now - tween.startTime);
      const rawT = tween.duration > 0 ? elapsed / tween.duration : 1;
      const eased = rawT >= 1 ? 1 : easeOutCubic(rawT);

      const entry = updates.get(tween.slotIndex) ?? {};
      entry[tween.field] = eased;
      updates.set(tween.slotIndex, entry);

      if (rawT >= 1) {
        activeCountsRef.current.delete(key);
      }
    }

    if (updates.size > 0) {
      setMediaSlots((prev) =>
        prev.map((slot, idx) => {
          const patch = updates.get(idx);
          return patch ? { ...slot, ...patch } : slot;
        })
      );
    }

    if (activeCountsRef.current.size > 0 && typeof window !== "undefined") {
      countRafRef.current = window.requestAnimationFrame(stepCountTweens);
    }
  }, []);

  const beginCountTween = React.useCallback(
    (slotIndex: number, field: CountField, duration: number) => {
      activeCountsRef.current.set(`${slotIndex}:${field}`, {
        slotIndex,
        field,
        startTime: Date.now(),
        duration,
      });
      if (countRafRef.current === 0 && typeof window !== "undefined") {
        countRafRef.current = window.requestAnimationFrame(stepCountTweens);
      }
    },
    [stepCountTweens]
  );

  const patchSlot = React.useCallback(
    (slotIndex: number, patch: Partial<IndustryMediaSlotState>) => {
      setMediaSlots((prev) =>
        prev.map((slot, idx) => (idx === slotIndex ? { ...slot, ...patch } : slot))
      );
    },
    []
  );

  const startSlotSequence = React.useCallback(
    (slotIndex: number, caseIndex: number) => {
      if (typeof window === "undefined") return;
      clearSlotTimers(slotIndex);

      const setStage = (stage: IndustryMediaStage) => patchSlot(slotIndex, { stage });
      patchSlot(slotIndex, {
        stage: 0,
        caseIndex,
        countA: 0,
        countB: 0,
        countC: 0,
      });

      const timers: number[] = [];
      const later = (ms: number, fn: () => void) => {
        const id = window.setTimeout(fn, ms);
        timers.push(id);
      };

      if (slotIndex === 0) {
        later(400, () => setStage(1));
        later(760, () => {
          setStage(2);
          beginCountTween(slotIndex, "countA", 460);
        });
        later(1220, () => {
          activeCountsRef.current.delete(`${slotIndex}:countA`);
          patchSlot(slotIndex, { stage: 3, countA: 1 });
          beginCountTween(slotIndex, "countB", 460);
        });
        later(1680, () => {
          activeCountsRef.current.delete(`${slotIndex}:countB`);
          patchSlot(slotIndex, { stage: 4, countB: 1 });
          beginCountTween(slotIndex, "countC", 440);
        });
        later(2160, () => {
          activeCountsRef.current.delete(`${slotIndex}:countC`);
          patchSlot(slotIndex, { stage: 5, countA: 1, countB: 1, countC: 1 });
        });
      } else {
        const caseCount = scenarioCaseCounts[slotIndex - 1] ?? 1;
        later(360, () => {
          setStage(1);
          beginCountTween(slotIndex, "countA", 400);
        });
        later(760, () => {
          activeCountsRef.current.delete(`${slotIndex}:countA`);
          patchSlot(slotIndex, { stage: 2, countA: 1 });
          beginCountTween(slotIndex, "countB", 460);
        });
        later(1240, () => {
          activeCountsRef.current.delete(`${slotIndex}:countB`);
          patchSlot(slotIndex, { stage: 3, countB: 1 });
          beginCountTween(slotIndex, "countC", 460);
        });
        later(1720, () => {
          activeCountsRef.current.delete(`${slotIndex}:countC`);
          patchSlot(slotIndex, { stage: 4, countC: 1 });
        });
        later(2080, () => {
          patchSlot(slotIndex, { stage: 5, countA: 1, countB: 1, countC: 1 });
        });

        if (caseCount > 1) {
          later(5280, () => setStage(0));
          later(5900, () => {
            if (!inViewRef.current[slotIndex] || tabHiddenRef.current) return;
            startSlotSequence(slotIndex, (caseIndex + 1) % caseCount);
          });
        }
      }

      slotTimersRef.current.set(slotIndex, timers);
    },
    [beginCountTween, clearSlotTimers, patchSlot, scenarioCaseCounts]
  );

  // Sync reducedMotion preference
  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Reset per-industry state on slug change
  React.useEffect(() => {
    clearAllChoreography();
    inViewRef.current = Array.from({ length: slotCount }, () => false);
    setMediaSlots(createInitialSlots(slotCount, reducedMotion));
    setOpenFaqIndex(null);
    setHoveredOtherIndustry(null);
  }, [clearAllChoreography, industryId, reducedMotion, slotCount]);

  // Cleanup choreography on unmount
  React.useEffect(() => clearAllChoreography, [clearAllChoreography]);

  // Adaptive navbar surface over dark/light sections
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    let rafId = 0;

    const updateSurface = () => {
      rafId = 0;
      const lightEl = lightSectionRef.current;
      if (lightEl) {
        const rect = lightEl.getBoundingClientRect();
        if (rect.top <= HEADER_PROBE_Y && rect.bottom > HEADER_PROBE_Y) {
          setHeaderSurface((prev) => (prev === "light" ? prev : "light"));
          return;
        }
      }
      const next: LandingHeaderSurface = window.scrollY > 24 ? "dark" : "hero";
      setHeaderSurface((prev) => (prev === next ? prev : next));
    };

    const schedule = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateSurface);
      }
    };

    updateSurface();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [industryId]);

  // In-view IntersectionObserver & visibility pause for all media choreography slots
  React.useEffect(() => {
    if (typeof window === "undefined") return;

    if (reducedMotion) {
      clearAllChoreography();
      setMediaSlots(createInitialSlots(slotCount, true));
      return;
    }

    const handleVisibility = () => {
      const hidden = typeof document !== "undefined" ? document.hidden : false;
      tabHiddenRef.current = hidden;

      if (hidden) {
        clearAllChoreography();
        return;
      }

      for (let idx = 0; idx < slotCount; idx++) {
        if (!inViewRef.current[idx]) continue;
        const currentSlot = mediaSlotsRef.current[idx];
        if (!currentSlot || currentSlot.stage < 5 || idx > 0) {
          startSlotSequence(idx, currentSlot?.caseIndex ?? 0);
        }
      }
    };

    if (typeof document !== "undefined") {
      tabHiddenRef.current = document.hidden;
      document.addEventListener("visibilitychange", handleVisibility);
    }

    if (typeof IntersectionObserver === "undefined") {
      for (let idx = 0; idx < slotCount; idx++) {
        inViewRef.current[idx] = true;
        if (!tabHiddenRef.current) {
          startSlotSequence(idx, 0);
        }
      }
      return () => {
        clearAllChoreography();
        if (typeof document !== "undefined") {
          document.removeEventListener("visibilitychange", handleVisibility);
        }
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const vh = window.innerHeight || 800;
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          const idx = mediaRefs.current.indexOf(el as HTMLDivElement);
          if (idx < 0) continue;

          if (entry.isIntersecting) {
            const enoughVisible =
              entry.intersectionRatio === undefined ||
              entry.intersectionRatio >= 0.25 ||
              entry.boundingClientRect.height > vh * 0.72;
            if (enoughVisible && !inViewRef.current[idx]) {
              inViewRef.current[idx] = true;
              if (!tabHiddenRef.current) {
                startSlotSequence(idx, 0);
              }
            }
          } else if (inViewRef.current[idx]) {
            inViewRef.current[idx] = false;
            clearSlotTimers(idx);
            patchSlot(idx, createSlotState(false));
          }
        }
      },
      { threshold: [0, 0.28] }
    );

    for (let idx = 0; idx < slotCount; idx++) {
      const el = mediaRefs.current[idx];
      if (el) {
        observer.observe(el);
      }
    }

    return () => {
      observer.disconnect();
      clearAllChoreography();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibility);
      }
    };
  }, [
    clearAllChoreography,
    clearSlotTimers,
    industryId,
    patchSlot,
    reducedMotion,
    slotCount,
    startSlotSequence,
  ]);

  // Scroll-driven parallax and section reveal fallbacks for browsers without animation-timeline
  React.useEffect(() => {
    if (typeof window === "undefined" || reducedMotion) return;

    const supportsScrollDriven =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("(animation-timeline: view()) and (animation-range: entry)");

    const revealEls = Array.from(document.querySelectorAll<HTMLElement>(".ind-scroll-reveal"));
    const parallaxFrames = Array.from(document.querySelectorAll<HTMLElement>(".ind-parallax-frame"));

    if (supportsScrollDriven) {
      return;
    }

    let revealObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined" && revealEls.length > 0) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.setAttribute("data-visible", "true");
              revealObserver?.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.12 }
      );
      for (const el of revealEls) {
        revealObserver.observe(el);
      }
    } else {
      for (const el of revealEls) {
        el.setAttribute("data-visible", "true");
      }
    }

    let rafId = 0;
    const visibleFrames = new Set<HTMLElement>();

    const updateParallax = () => {
      rafId = 0;
      const vh = window.innerHeight || 1;
      for (const frame of parallaxFrames) {
        if (visibleFrames.size > 0 && !visibleFrames.has(frame)) continue;
        const inner = frame.querySelector<HTMLElement>(".ind-parallax-inner");
        if (!inner) continue;
        const rect = frame.getBoundingClientRect();
        const progress = clamp01((vh - rect.top) / Math.max(1, vh + rect.height));
        const shiftPct = (progress * 2 - 1) * 9;
        inner.style.transform = `translate3d(0, ${shiftPct.toFixed(2)}%, 0)`;
      }
    };

    const scheduleParallax = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    let frameObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined" && parallaxFrames.length > 0) {
      frameObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const target = entry.target as HTMLElement;
            if (entry.isIntersecting) {
              visibleFrames.add(target);
            } else {
              visibleFrames.delete(target);
            }
          }
          if (visibleFrames.size > 0) scheduleParallax();
        },
        { threshold: 0 }
      );
      for (const frame of parallaxFrames) {
        frameObserver.observe(frame);
      }
    }

    updateParallax();
    window.addEventListener("scroll", scheduleParallax, { passive: true });
    window.addEventListener("resize", scheduleParallax, { passive: true });

    return () => {
      revealObserver?.disconnect();
      frameObserver?.disconnect();
      window.removeEventListener("scroll", scheduleParallax);
      window.removeEventListener("resize", scheduleParallax);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      for (const frame of parallaxFrames) {
        const inner = frame.querySelector<HTMLElement>(".ind-parallax-inner");
        if (inner) inner.style.transform = "";
      }
    };
  }, [industryId, reducedMotion]);

  const toggleFaq = React.useCallback((index: number) => {
    setOpenFaqIndex((prev) => (prev === index ? null : index));
  }, []);

  React.useEffect(
    () => setupFaqCurtainParallaxFallback(reducedMotion),
    [industryId, reducedMotion]
  );

  const scrollToApproach = React.useCallback(() => {
    if (typeof document === "undefined") return;
    const el = document.getElementById("pendekatan");
    if (!el) return;
    el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }, [reducedMotion]);

  return {
    lightSectionRef,
    headerSurface,
    reducedMotion,
    mediaSlots,
    setMediaRef,
    openFaqIndex,
    hoveredOtherIndustry,
    toggleFaq,
    setHoveredOtherIndustry,
    scrollToApproach,
  };
}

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
  field: CountField;
  startTime: number;
  duration: number;
}

function createSlotState(settled: boolean): IndustryMediaSlotState {
  return settled
    ? { stage: 5, caseIndex: 0, countA: 1, countB: 1, countC: 1 }
    : { stage: 0, caseIndex: 0, countA: 0, countB: 0, countC: 0 };
}

function easeOutCubic(t: number): number {
  const clamped = clamp01(t);
  return 1 - Math.pow(1 - clamped, 3);
}

/**
 * Coordinates the `/industry` and `/industry/[slug]` adaptive header surface,
 * active scenario tracking for the sticky blur-crossfade showcase, stepped
 * counting/pin choreography for the active scenario, FAQ accordion, and
 * scroll-driven parallax fallbacks.
 */
export function useIndustryDetail(industryId: IndustrySlug): IndustryPageState {
  const scenarioCaseCounts = React.useMemo(
    () => getIndustryDetail(industryId).scenarios.map((scenario) => scenario.cases.length),
    [industryId]
  );
  const scenarioCount = scenarioCaseCounts.length;

  const lightSectionRef = React.useRef<HTMLElement | null>(null);
  const scenariosStageRef = React.useRef<HTMLDivElement | null>(null);
  const scenarioStepRefs = React.useRef<Array<HTMLElement | null>>([]);
  const scenarioStepCallbacks = React.useRef<Array<(el: HTMLElement | null) => void>>([]);
  const curtainLayerRefs = React.useRef<Array<HTMLDivElement | null>>([]);
  const curtainLayerCallbacks = React.useRef<Array<(el: HTMLDivElement | null) => void>>([]);

  const timersRef = React.useRef<number[]>([]);
  const activeCountsRef = React.useRef<Map<CountField, ActiveCountTween>>(new Map());
  const countRafRef = React.useRef<number>(0);
  const sequenceRunIdRef = React.useRef(0);
  const stageInViewRef = React.useRef(false);
  const tabHiddenRef = React.useRef(false);

  const [headerSurface, setHeaderSurface] = React.useState<LandingHeaderSurface>("hero");
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [isStageInView, setIsStageInView] = React.useState(false);
  const [activeScenarioIndex, setActiveScenarioIndex] = React.useState(0);
  const activeScenarioIndexRef = React.useRef(activeScenarioIndex);
  activeScenarioIndexRef.current = activeScenarioIndex;

  const [slotState, setSlotState] = React.useState<{
    scenarioIndex: number;
    slot: IndustryMediaSlotState;
  }>(() => ({
    scenarioIndex: 0,
    slot: createSlotState(false),
  }));

  const activeScenarioSlot = React.useMemo<IndustryMediaSlotState>(() => {
    if (reducedMotion) return createSlotState(true);
    if (!isStageInView || slotState.scenarioIndex !== activeScenarioIndex) {
      return createSlotState(false);
    }
    return slotState.slot;
  }, [activeScenarioIndex, isStageInView, reducedMotion, slotState]);

  const activeSlotRef = React.useRef(activeScenarioSlot);
  activeSlotRef.current = activeScenarioSlot;

  const [openFaqIndex, setOpenFaqIndex] = React.useState<number | null>(null);
  const [hoveredOtherIndustry, setHoveredOtherIndustry] = React.useState<IndustrySlug | null>(null);

  const setScenarioStepRef = React.useCallback((index: number) => {
    let cb = scenarioStepCallbacks.current[index];
    if (!cb) {
      cb = (el: HTMLElement | null) => {
        scenarioStepRefs.current[index] = el;
      };
      scenarioStepCallbacks.current[index] = cb;
    }
    return cb;
  }, []);

  const setCurtainLayerRef = React.useCallback((index: number) => {
    let cb = curtainLayerCallbacks.current[index];
    if (!cb) {
      cb = (el: HTMLDivElement | null) => {
        curtainLayerRefs.current[index] = el;
      };
      curtainLayerCallbacks.current[index] = cb;
    }
    return cb;
  }, []);

  const clearChoreography = React.useCallback(() => {
    sequenceRunIdRef.current += 1;
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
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
    const patch: Partial<IndustryMediaSlotState> = {};
    let hasUpdates = false;

    for (const [field, tween] of activeCountsRef.current.entries()) {
      const elapsed = Math.max(0, now - tween.startTime);
      const rawT = tween.duration > 0 ? elapsed / tween.duration : 1;
      patch[field] = rawT >= 1 ? 1 : easeOutCubic(rawT);
      hasUpdates = true;

      if (rawT >= 1) {
        activeCountsRef.current.delete(field);
      }
    }

    if (hasUpdates) {
      const currentScenarioIdx = activeScenarioIndexRef.current;
      setSlotState((prev) =>
        prev.scenarioIndex === currentScenarioIdx
          ? { scenarioIndex: prev.scenarioIndex, slot: { ...prev.slot, ...patch } }
          : prev
      );
    }

    if (activeCountsRef.current.size > 0 && typeof window !== "undefined") {
      countRafRef.current = window.requestAnimationFrame(stepCountTweens);
    }
  }, []);

  const beginCountTween = React.useCallback(
    (field: CountField, duration: number) => {
      activeCountsRef.current.set(field, {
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
    (scenarioIdx: number, patch: Partial<IndustryMediaSlotState>) => {
      setSlotState((prev) =>
        prev.scenarioIndex === scenarioIdx
          ? { scenarioIndex: prev.scenarioIndex, slot: { ...prev.slot, ...patch } }
          : prev
      );
    },
    []
  );

  const startScenarioSequence = React.useCallback(
    (scenarioIdx: number, caseIndex: number) => {
      if (typeof window === "undefined") return;
      clearChoreography();
      const runId = sequenceRunIdRef.current;

      const setStage = (stage: IndustryMediaStage) => patchSlot(scenarioIdx, { stage });
      setSlotState({
        scenarioIndex: scenarioIdx,
        slot: {
          stage: 0,
          caseIndex,
          countA: 0,
          countB: 0,
          countC: 0,
        },
      });

      const caseCount = scenarioCaseCounts[scenarioIdx] ?? 1;
      const later = (ms: number, fn: () => void) => {
        const id = window.setTimeout(() => {
          if (runId !== sequenceRunIdRef.current) return;
          fn();
        }, ms);
        timersRef.current.push(id);
      };

      later(280, () => {
        setStage(1);
        beginCountTween("countA", 400);
      });
      later(680, () => {
        activeCountsRef.current.delete("countA");
        patchSlot(scenarioIdx, { stage: 2, countA: 1 });
        beginCountTween("countB", 460);
      });
      later(1160, () => {
        activeCountsRef.current.delete("countB");
        patchSlot(scenarioIdx, { stage: 3, countB: 1 });
        beginCountTween("countC", 460);
      });
      later(1640, () => {
        activeCountsRef.current.delete("countC");
        patchSlot(scenarioIdx, { stage: 4, countC: 1 });
      });
      later(2000, () => {
        patchSlot(scenarioIdx, { stage: 5, countA: 1, countB: 1, countC: 1 });
      });

      if (caseCount > 1) {
        later(5200, () => setStage(0));
        later(5820, () => {
          if (!stageInViewRef.current || tabHiddenRef.current) return;
          startScenarioSequence(scenarioIdx, (caseIndex + 1) % caseCount);
        });
      }
    },
    [beginCountTween, clearChoreography, patchSlot, scenarioCaseCounts]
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
    clearChoreography();
    stageInViewRef.current = false;
    setIsStageInView(false);
    setActiveScenarioIndex(0);
    setSlotState({ scenarioIndex: 0, slot: createSlotState(reducedMotion) });
    setOpenFaqIndex(null);
    setHoveredOtherIndustry(null);
  }, [clearChoreography, industryId, reducedMotion]);

  // Cleanup on unmount
  React.useEffect(() => clearChoreography, [clearChoreography]);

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

  // Track active scenario step closest to viewport center
  React.useEffect(() => {
    if (typeof window === "undefined" || scenarioCount <= 0) return;
    let rafId = 0;

    const updateActiveStep = () => {
      rafId = 0;
      const centerY = (window.innerHeight || 800) * 0.5;
      let bestIdx = 0;
      let bestDist = Number.POSITIVE_INFINITY;

      for (let i = 0; i < scenarioCount; i++) {
        const stepEl = scenarioStepRefs.current[i];
        if (!stepEl) continue;
        const rect = stepEl.getBoundingClientRect();
        const stepCenter = rect.top + rect.height * 0.5;
        const dist = Math.abs(stepCenter - centerY);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }

      setActiveScenarioIndex((prev) => (prev === bestIdx ? prev : bestIdx));
    };

    const schedule = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateActiveStep);
      }
    };

    updateActiveStep();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [industryId, scenarioCount]);

  // Observe scenarios stage visibility independently of activeScenarioIndex
  React.useEffect(() => {
    if (typeof window === "undefined") return;

    if (reducedMotion) {
      stageInViewRef.current = true;
      setIsStageInView(true);
      return;
    }

    const stageEl = scenariosStageRef.current;
    if (typeof IntersectionObserver === "undefined" || !stageEl) {
      stageInViewRef.current = true;
      setIsStageInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target !== stageEl) continue;
          const nextInView = entry.isIntersecting;
          if (stageInViewRef.current !== nextInView) {
            stageInViewRef.current = nextInView;
            setIsStageInView(nextInView);
          }
        }
      },
      { threshold: 0.01 }
    );

    observer.observe(stageEl);

    return () => {
      observer.disconnect();
    };
  }, [industryId, reducedMotion]);

  // Run stepped choreography whenever the stage is in view or activeScenarioIndex changes
  React.useEffect(() => {
    if (typeof window === "undefined") return;

    if (reducedMotion) {
      clearChoreography();
      setSlotState({ scenarioIndex: activeScenarioIndex, slot: createSlotState(true) });
      return;
    }

    if (!isStageInView) {
      clearChoreography();
      setSlotState({ scenarioIndex: activeScenarioIndex, slot: createSlotState(false) });
      return;
    }

    const handleVisibility = () => {
      const hidden = typeof document !== "undefined" ? document.hidden : false;
      tabHiddenRef.current = hidden;

      if (hidden) {
        clearChoreography();
        return;
      }

      if (stageInViewRef.current) {
        startScenarioSequence(activeScenarioIndex, activeSlotRef.current.caseIndex);
      }
    };

    if (typeof document !== "undefined") {
      tabHiddenRef.current = document.hidden;
      document.addEventListener("visibilitychange", handleVisibility);
    }

    if (!tabHiddenRef.current) {
      startScenarioSequence(activeScenarioIndex, 0);
    }

    return () => {
      clearChoreography();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibility);
      }
    };
  }, [activeScenarioIndex, clearChoreography, industryId, isStageInView, reducedMotion, startScenarioSequence]);

  // Scroll-driven parallax and section reveal fallbacks for browsers without animation-timeline
  React.useEffect(() => {
    if (typeof window === "undefined" || reducedMotion) return;

    const supportsScrollDriven =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("(animation-timeline: view()) and (animation-range: entry)");

    if (supportsScrollDriven) {
      return;
    }

    const revealEls = Array.from(document.querySelectorAll<HTMLElement>(".ind-scroll-reveal"));
    const parallaxFrames = Array.from(document.querySelectorAll<HTMLElement>(".ind-parallax-frame"));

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

    const updateFallbackAnimations = () => {
      rafId = 0;
      const vh = window.innerHeight || 1;

      for (const frame of parallaxFrames) {
        if (visibleFrames.size > 0 && !visibleFrames.has(frame)) continue;
        const inner = frame.querySelector<HTMLElement>(".ind-parallax-inner");
        if (!inner) continue;
        const rect = frame.getBoundingClientRect();
        if (frame.classList.contains("ind-hero-full")) {
          const heroProgress = clamp01(-rect.top / Math.max(1, rect.height));
          const maxTravel = (window.innerWidth || 768) >= 768 ? 26 : 19;
          inner.style.transform = `translate3d(0, ${(heroProgress * maxTravel).toFixed(2)}%, 0)`;
          continue;
        }
        const progress = clamp01((vh - rect.top) / Math.max(1, vh + rect.height));
        const shiftPct = (progress * 2 - 1) * 9;
        inner.style.transform = `translate3d(0, ${shiftPct.toFixed(2)}%, 0)`;
      }

      const stageEl = scenariosStageRef.current;
      if (stageEl) {
        const stageRect = stageEl.getBoundingClientRect();
        const stageProgress = clamp01((vh - stageRect.top) / Math.max(1, vh + stageRect.height));
        const stageShiftPct = (stageProgress * 2 - 1) * 9;

        for (let i = 0; i < scenarioCount; i++) {
          const layerEl = curtainLayerRefs.current[i];
          if (!layerEl) continue;
          const inner = layerEl.querySelector<HTMLElement>(".ind-curtain-parallax-inner");
          if (inner) {
            inner.style.transform = `translate3d(0, ${stageShiftPct.toFixed(2)}%, 0)`;
          }
        }
      }
    };

    const scheduleUpdate = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateFallbackAnimations);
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
          if (visibleFrames.size > 0) scheduleUpdate();
        },
        { threshold: 0 }
      );
      for (const frame of parallaxFrames) {
        frameObserver.observe(frame);
      }
    }

    updateFallbackAnimations();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      revealObserver?.disconnect();
      frameObserver?.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      for (const frame of parallaxFrames) {
        const inner = frame.querySelector<HTMLElement>(".ind-parallax-inner");
        if (inner) inner.style.transform = "";
      }
      for (let i = 0; i < scenarioCount; i++) {
        const layerEl = curtainLayerRefs.current[i];
        if (!layerEl) continue;
        const inner = layerEl.querySelector<HTMLElement>(".ind-curtain-parallax-inner");
        if (inner) inner.style.transform = "";
      }
    };
  }, [industryId, reducedMotion, scenarioCount]);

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
    scenariosStageRef,
    headerSurface,
    reducedMotion,
    activeScenarioIndex,
    activeScenarioSlot,
    setScenarioStepRef,
    setCurtainLayerRef,
    openFaqIndex,
    hoveredOtherIndustry,
    toggleFaq,
    setHoveredOtherIndustry,
    scrollToApproach,
  };
}

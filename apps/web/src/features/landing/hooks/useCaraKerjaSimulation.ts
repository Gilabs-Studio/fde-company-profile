"use client";

import * as React from "react";
import type {
  CaraKerjaDeliveryTab,
  CaraKerjaHeroSlot,
  CaraKerjaPreviewStyle,
  CaraKerjaSimulationState,
  CaraKerjaStepId,
  CaraKerjaSubBeat,
  CaraKerjaWorkspaceTab,
  LandingHeaderSurface,
} from "../types/landing.types";
import { setupFaqCurtainParallaxFallback } from "../utils/faqParallaxFallback.utils";
import { clamp01 } from "../utils/triangleReveal.utils";

const STEP_IDS: ReadonlyArray<CaraKerjaStepId> = ["form", "queue", "workspace", "delivery"];
const DESKTOP_MIN_WIDTH = 1024;
const CLICK_SCROLL_LOCK_MS = 700;
const TYPING_START_MS = 450;
const TYPING_CHAR_MS = 22;
const CURSOR_TRAVEL_MS = 560;
const CURSOR_PRESS_MS = 200;
const BEAT_RESTART_MS = 2600;
const HERO_ITEM_COUNT = 3;
const HERO_CYCLE_MS = 3000;
const CUE_PARALLAX_RATIO = 0.52;

export const CARA_KERJA_DEMO_DESCRIPTION =
  "Kasir multi-cabang dengan cetak struk, sinkronisasi stok gudang, dan laporan laba rugi bulanan.";

/** Cursor resting target while a beat is idle or before the first click of a step. */
const STEP_REST_TARGET: Record<CaraKerjaStepId, string> = {
  form: "form-desc",
  queue: "queue-open",
  workspace: "ws-tab-gantt",
  delivery: "deliv-download",
};

/** Percent fallback used only when layout cannot be measured (e.g. jsdom). */
const FALLBACK_COORDS: Record<string, { x: string; y: string }> = {
  "form-desc": { x: "40%", y: "36%" },
  "form-add-feature": { x: "82%", y: "52%" },
  "form-style-modern": { x: "40%", y: "88%" },
  "form-submit": { x: "86%", y: "88%" },
  "queue-promote": { x: "70%", y: "70%" },
  "queue-open": { x: "88%", y: "54%" },
  "ws-tab-gantt": { x: "84%", y: "16%" },
  "ws-approve": { x: "84%", y: "88%" },
  "deliv-download": { x: "84%", y: "40%" },
  "deliv-tab-apps": { x: "84%", y: "16%" },
  "deliv-verify": { x: "80%", y: "66%" },
};

function isHeaderOverLightZone(lightEl: HTMLElement | null): boolean {
  if (!lightEl) return false;
  const headerProbeY = 72;
  const rect = lightEl.getBoundingClientRect();
  return rect.top <= headerProbeY && rect.bottom > headerProbeY;
}

/**
 * Coordinates the `/cara-kerja` hero card stack, bottom scroll cue parallax, read-only dashboard
 * choreography (cursor lands on measured targets before each click), and sticky step sync.
 */
export function useCaraKerjaSimulation(): CaraKerjaSimulationState {
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const lightSectionRef = React.useRef<HTMLElement | null>(null);
  const walkthroughTrackRef = React.useRef<HTMLDivElement | null>(null);
  const heroStackRef = React.useRef<HTMLDivElement | null>(null);
  const heroCueWrapRef = React.useRef<HTMLDivElement | null>(null);
  const heroVideoRefs = React.useRef<Array<HTMLVideoElement | null>>([]);
  const heroVideoCallbacksRef = React.useRef<Array<(el: HTMLVideoElement | null) => void>>([]);
  const heroHoveredRef = React.useRef(false);
  const scrollLockUntilRef = React.useRef(0);

  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [headerSurface, setHeaderSurface] = React.useState<LandingHeaderSurface>("hero");
  const [heroStackIndex, setHeroStackIndex] = React.useState(0);
  const [heroHovered, setHeroHoveredState] = React.useState(false);
  const [heroInView, setHeroInView] = React.useState(true);
  const [activeStepIndex, setActiveStepIndex] = React.useState(0);
  const [subBeat, setSubBeat] = React.useState<CaraKerjaSubBeat>(0);
  const [stageInView, setStageInView] = React.useState(true);
  const [tabHidden, setTabHidden] = React.useState(false);
  const [cursorClicking, setCursorClicking] = React.useState(false);
  const [cursorTargetId, setCursorTargetId] = React.useState<string>(STEP_REST_TARGET.form);
  const [pressedTargetId, setPressedTargetId] = React.useState<string | null>(null);

  // Step 01
  const [typedLength, setTypedLength] = React.useState(0);
  const [extraFeatureAdded, setExtraFeatureAdded] = React.useState(false);
  const [previewStyle, setPreviewStyle] = React.useState<CaraKerjaPreviewStyle>("clean");
  const [formSubmitted, setFormSubmitted] = React.useState(false);

  // Step 02
  const [fdeConfirmed, setFdeConfirmed] = React.useState(false);
  const [priorityPromoted, setPriorityPromoted] = React.useState(false);
  const [slotActive, setSlotActive] = React.useState(false);

  // Step 03
  const [workspaceTab, setWorkspaceTab] = React.useState<CaraKerjaWorkspaceTab>("list");
  const [completedFeaturesCount, setCompletedFeaturesCount] = React.useState<1 | 2 | 3>(1);
  const [releaseApproved, setReleaseApproved] = React.useState(false);

  // Step 04
  const [deliveryTab, setDeliveryTab] = React.useState<CaraKerjaDeliveryTab>("assets");
  const [zipDownloaded, setZipDownloaded] = React.useState(false);
  const [appLiveHealthy, setAppLiveHealthy] = React.useState(false);
  const [openFaqIndex, setOpenFaqIndex] = React.useState<number | null>(null);

  const activeStep: CaraKerjaStepId = STEP_IDS[activeStepIndex] ?? "form";
  const isTypingDone = typedLength >= CARA_KERJA_DEMO_DESCRIPTION.length;

  const setHeroVideoRef = React.useCallback((index: number) => {
    let cb = heroVideoCallbacksRef.current[index];
    if (!cb) {
      cb = (el: HTMLVideoElement | null) => {
        heroVideoRefs.current[index] = el;
      };
      heroVideoCallbacksRef.current[index] = cb;
    }
    return cb;
  }, []);

  const setHeroHovered = React.useCallback((hovered: boolean) => {
    heroHoveredRef.current = hovered;
    setHeroHoveredState(hovered);
  }, []);

  const selectHeroCard = React.useCallback((index: number) => {
    setHeroStackIndex(((index % HERO_ITEM_COUNT) + HERO_ITEM_COUNT) % HERO_ITEM_COUNT);
  }, []);

  const getHeroSlot = React.useCallback(
    (index: number): CaraKerjaHeroSlot => {
      const diff = (((index - heroStackIndex) % HERO_ITEM_COUNT) + HERO_ITEM_COUNT) % HERO_ITEM_COUNT;
      if (diff === 0) return "center";
      return diff === 1 ? "top" : "bottom";
    },
    [heroStackIndex]
  );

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
    if (typeof document === "undefined") return;
    const onVisibility = () => setTabHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  React.useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) setStageInView(entry.isIntersecting);
      },
      { threshold: 0.08, rootMargin: "80px 0px" }
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const stack = heroStackRef.current;
    if (!stack || typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) setHeroInView(entry.isIntersecting);
      },
      { threshold: 0.2 }
    );
    observer.observe(stack);
    return () => observer.disconnect();
  }, []);

  // Scroll: adaptive header, slower bottom-center scroll cue, sticky walkthrough step sync
  React.useEffect(() => {
    if (typeof window === "undefined") return;

    let rafId = 0;

    const updateOnScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      if (y <= 24) {
        setHeaderSurface("hero");
      } else if (isHeaderOverLightZone(lightSectionRef.current)) {
        setHeaderSurface("light");
      } else {
        setHeaderSurface("dark");
      }

      const cue = heroCueWrapRef.current;
      if (cue) {
        if (reducedMotion) {
          cue.style.setProperty("--ck-cue-parallax-y", "0px");
          cue.style.setProperty("--ck-cue-opacity", "1");
        } else {
          const vh = window.innerHeight || 1;
          const offset = Math.round(Math.min(y, vh) * CUE_PARALLAX_RATIO);
          cue.style.setProperty("--ck-cue-parallax-y", `${offset}px`);
          cue.style.setProperty("--ck-cue-opacity", clamp01(1 - y / (vh * 0.78)).toFixed(3));
        }
      }

      const track = walkthroughTrackRef.current;
      if (
        !track ||
        reducedMotion ||
        window.innerWidth < DESKTOP_MIN_WIDTH ||
        Date.now() < scrollLockUntilRef.current
      ) {
        return;
      }

      const maxTravel = Math.max(0, track.offsetHeight - window.innerHeight);
      if (maxTravel <= 0) return;

      const rect = track.getBoundingClientRect();
      if (rect.top > 0 || rect.bottom < window.innerHeight) return;

      const progress = clamp01(-rect.top / maxTravel);
      const nextIndex = Math.min(
        STEP_IDS.length - 1,
        Math.max(0, Math.floor(progress * STEP_IDS.length * 0.9999))
      );
      setActiveStepIndex((prev) => (prev === nextIndex ? prev : nextIndex));
    };

    const schedule = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateOnScroll);
      }
    };

    updateOnScroll();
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

  // Hero card stack: image-only auto-cycle on a calm interval, paused while hovered
  React.useEffect(() => {
    if (reducedMotion || tabHidden || !heroInView || heroHovered) return;
    const timer = window.setTimeout(() => {
      if (heroHoveredRef.current) return;
      setHeroStackIndex((prev) => (prev + 1) % HERO_ITEM_COUNT);
    }, HERO_CYCLE_MS);
    return () => window.clearTimeout(timer);
  }, [heroHovered, heroInView, heroStackIndex, reducedMotion, tabHidden]);

  // Video plays only while the center card is hovered; every other card stays a still image
  React.useEffect(() => {
    let active = true;

    const stopAll = () => {
      for (let i = 0; i < HERO_ITEM_COUNT; i++) {
        const v = heroVideoRefs.current[i];
        if (!v) continue;
        if (!v.paused) v.pause();
        if (v.dataset.playing === "true") {
          v.dataset.playing = "false";
        }
        if (v.currentTime > 0) {
          try {
            v.currentTime = 0;
          } catch {
            // Ignore seek errors when media metadata is not yet loaded
          }
        }
      }
    };

    const video = heroVideoRefs.current[heroStackIndex];
    const src = video?.dataset.src;
    if (!heroHovered || reducedMotion || !video || !src) {
      stopAll();
      return () => {
        active = false;
      };
    }

    for (let i = 0; i < HERO_ITEM_COUNT; i++) {
      const other = heroVideoRefs.current[i];
      if (other && other !== video) {
        if (!other.paused) other.pause();
        other.dataset.playing = "false";
      }
    }

    if (!video.getAttribute("src")) {
      video.preload = "auto";
      video.src = src;
    }

    const markPlaying = () => {
      if (active && heroHoveredRef.current) {
        video.dataset.playing = "true";
      }
    };

    video.addEventListener("playing", markPlaying);
    if (typeof video.play === "function") {
      const attempt = video.play();
      if (attempt && typeof attempt.then === "function") {
        attempt.then(markPlaying).catch(() => {});
      }
    }

    return () => {
      active = false;
      video.removeEventListener("playing", markPlaying);
      stopAll();
    };
  }, [heroHovered, heroStackIndex, reducedMotion]);

  // Measure the real target element so the cursor lands exactly on it
  React.useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const place = () => {
      const stageRect = stage.getBoundingClientRect();
      const el = cursorTargetId
        ? stage.querySelector<HTMLElement>(`[data-sim-target="${cursorTargetId}"]`)
        : null;
      let x: string | null = null;
      let y: string | null = null;

      if (el && stageRect.width > 0) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          x = `${Math.round(rect.left - stageRect.left + Math.min(rect.width * 0.5, 96))}px`;
          y = `${Math.round(rect.top - stageRect.top + rect.height * 0.5)}px`;
        }
      }
      if (x === null || y === null) {
        const fallback = FALLBACK_COORDS[cursorTargetId] ?? { x: "50%", y: "50%" };
        x = fallback.x;
        y = fallback.y;
      }
      stage.style.setProperty("--ck-cur-x", x);
      stage.style.setProperty("--ck-cur-y", y);
    };

    place();
    if (typeof window === "undefined") return;
    window.addEventListener("resize", place, { passive: true });
    return () => window.removeEventListener("resize", place);
  }, [
    cursorTargetId,
    activeStep,
    deliveryTab,
    workspaceTab,
    priorityPromoted,
    extraFeatureAdded,
    previewStyle,
  ]);

  React.useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.style.setProperty("--ck-cur-scale", cursorClicking ? "0.84" : "1");
  }, [cursorClicking]);

  // Reset or populate state when the step changes
  React.useEffect(() => {
    setSubBeat(0);
    setCursorClicking(false);
    setPressedTargetId(null);
    setCursorTargetId(STEP_REST_TARGET[activeStep]);

    if (reducedMotion) {
      setTypedLength(CARA_KERJA_DEMO_DESCRIPTION.length);
      setExtraFeatureAdded(true);
      setPreviewStyle("modern");
      setFormSubmitted(true);
      setFdeConfirmed(true);
      setPriorityPromoted(true);
      setSlotActive(true);
      setWorkspaceTab("gantt");
      setCompletedFeaturesCount(3);
      setReleaseApproved(true);
      setDeliveryTab("apps");
      setZipDownloaded(true);
      setAppLiveHealthy(true);
      return;
    }

    if (activeStep === "form") {
      setTypedLength(0);
      setExtraFeatureAdded(false);
      setPreviewStyle("clean");
      setFormSubmitted(false);
    } else if (activeStep === "queue") {
      setFdeConfirmed(false);
      setPriorityPromoted(false);
      setSlotActive(false);
    } else if (activeStep === "workspace") {
      setWorkspaceTab("list");
      setCompletedFeaturesCount(1);
      setReleaseApproved(false);
    } else {
      setDeliveryTab("assets");
      setZipDownloaded(false);
      setAppLiveHealthy(false);
    }
  }, [activeStep, reducedMotion]);

  // 4-beat choreography: cursor travels to the target, presses it, then the UI reacts
  React.useEffect(() => {
    if (reducedMotion || !stageInView || tabHidden) return;

    const cleanups: Array<() => void> = [];
    const later = (ms: number, fn: () => void) => {
      const id = window.setTimeout(fn, ms);
      cleanups.push(() => window.clearTimeout(id));
    };

    const moveAndClick = (targetId: string, holdMs: number, onCommit: () => void) => {
      later(holdMs, () => setCursorTargetId(targetId));
      later(holdMs + CURSOR_TRAVEL_MS, () => {
        setCursorClicking(true);
        setPressedTargetId(targetId);
      });
      later(holdMs + CURSOR_TRAVEL_MS + CURSOR_PRESS_MS, () => {
        setCursorClicking(false);
        setPressedTargetId(null);
        onCommit();
      });
    };

    const wait = (holdMs: number, onCommit: () => void) => later(holdMs, onCommit);

    const restart = (reset: () => void) =>
      later(BEAT_RESTART_MS, () => {
        reset();
        setCursorTargetId(STEP_REST_TARGET[activeStep]);
        setSubBeat(0);
      });

    if (activeStep === "form") {
      if (subBeat === 0) {
        if (!isTypingDone) {
          let interval = 0;
          const startId = window.setTimeout(() => {
            interval = window.setInterval(() => {
              setTypedLength((prev) => Math.min(CARA_KERJA_DEMO_DESCRIPTION.length, prev + 1));
            }, TYPING_CHAR_MS);
          }, TYPING_START_MS);
          cleanups.push(() => {
            window.clearTimeout(startId);
            if (interval) window.clearInterval(interval);
          });
        } else {
          moveAndClick("form-add-feature", 500, () => {
            setExtraFeatureAdded(true);
            setSubBeat(1);
          });
        }
      } else if (subBeat === 1) {
        moveAndClick("form-style-modern", 700, () => {
          setPreviewStyle("modern");
          setSubBeat(2);
        });
      } else if (subBeat === 2) {
        moveAndClick("form-submit", 700, () => {
          setFormSubmitted(true);
          setSubBeat(3);
        });
      } else {
        restart(() => {
          setTypedLength(0);
          setExtraFeatureAdded(false);
          setPreviewStyle("clean");
          setFormSubmitted(false);
        });
      }
    } else if (activeStep === "queue") {
      if (subBeat === 0) {
        wait(1300, () => {
          setFdeConfirmed(true);
          setSubBeat(1);
        });
      } else if (subBeat === 1) {
        moveAndClick("queue-promote", 600, () => {
          setPriorityPromoted(true);
          setSubBeat(2);
        });
      } else if (subBeat === 2) {
        moveAndClick("queue-open", 800, () => {
          setSlotActive(true);
          setSubBeat(3);
        });
      } else {
        restart(() => {
          setFdeConfirmed(false);
          setPriorityPromoted(false);
          setSlotActive(false);
        });
      }
    } else if (activeStep === "workspace") {
      if (subBeat === 0) {
        moveAndClick("ws-tab-gantt", 900, () => {
          setWorkspaceTab("gantt");
          setSubBeat(1);
        });
      } else if (subBeat === 1) {
        wait(1400, () => {
          setCompletedFeaturesCount(2);
          setSubBeat(2);
        });
      } else if (subBeat === 2) {
        moveAndClick("ws-approve", 900, () => {
          setCompletedFeaturesCount(3);
          setReleaseApproved(true);
          setSubBeat(3);
        });
      } else {
        restart(() => {
          setWorkspaceTab("list");
          setCompletedFeaturesCount(1);
          setReleaseApproved(false);
        });
      }
    } else {
      if (subBeat === 0) {
        moveAndClick("deliv-download", 900, () => {
          setZipDownloaded(true);
          setSubBeat(1);
        });
      } else if (subBeat === 1) {
        moveAndClick("deliv-tab-apps", 900, () => {
          setDeliveryTab("apps");
          setSubBeat(2);
        });
      } else if (subBeat === 2) {
        moveAndClick("deliv-verify", 800, () => {
          setAppLiveHealthy(true);
          setSubBeat(3);
        });
      } else {
        restart(() => {
          setDeliveryTab("assets");
          setZipDownloaded(false);
          setAppLiveHealthy(false);
        });
      }
    }

    return () => cleanups.forEach((fn) => fn());
  }, [activeStep, isTypingDone, reducedMotion, stageInView, subBeat, tabHidden]);

  const selectStep = React.useCallback(
    (index: number, scrollToStep = false) => {
      const clamped = Math.max(0, Math.min(STEP_IDS.length - 1, index));
      setActiveStepIndex(clamped);

      if (!scrollToStep || typeof window === "undefined") return;

      const track = walkthroughTrackRef.current;
      const lightSection = lightSectionRef.current;

      if (track && !reducedMotion && window.innerWidth >= DESKTOP_MIN_WIDTH) {
        const maxTravel = Math.max(0, track.offsetHeight - window.innerHeight);
        if (maxTravel > 0) {
          const trackTop = window.scrollY + track.getBoundingClientRect().top;
          const targetProgress = (clamped + 0.35) / STEP_IDS.length;
          const targetScrollY = Math.round(trackTop + targetProgress * maxTravel);
          scrollLockUntilRef.current = Date.now() + CLICK_SCROLL_LOCK_MS;
          window.scrollTo({ top: targetScrollY, behavior: "smooth" });
          return;
        }
      }

      if (lightSection && typeof lightSection.scrollIntoView === "function") {
        lightSection.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "start",
        });
      }
    },
    [reducedMotion]
  );

  const scrollToTheater = React.useCallback(() => {
    const el = lightSectionRef.current;
    if (!el || typeof el.scrollIntoView !== "function") return;
    el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }, [reducedMotion]);

  const toggleFaq = React.useCallback((index: number) => {
    setOpenFaqIndex((prev) => (prev === index ? null : index));
  }, []);

  React.useEffect(() => setupFaqCurtainParallaxFallback(reducedMotion), [reducedMotion]);

  return {
    stageRef,
    lightSectionRef,
    walkthroughTrackRef,
    heroStackRef,
    heroCueWrapRef,
    setHeroVideoRef,
    headerSurface,
    heroStackIndex,
    getHeroSlot,
    selectHeroCard,
    setHeroHovered,
    activeStepIndex,
    activeStep,
    subBeat,
    reducedMotion,
    cursorClicking,
    pressedTargetId,
    typedDescription: CARA_KERJA_DEMO_DESCRIPTION.slice(0, typedLength),
    isTyping:
      !reducedMotion && activeStep === "form" && subBeat === 0 && !isTypingDone && stageInView,
    extraFeatureAdded,
    previewStyle,
    formSubmitted,
    fdeConfirmed,
    priorityPromoted,
    slotActive,
    workspaceTab,
    completedFeaturesCount,
    releaseApproved,
    deliveryTab,
    zipDownloaded,
    appLiveHealthy,
    openFaqIndex,
    toggleFaq,
    selectStep,
    scrollToTheater,
  };
}

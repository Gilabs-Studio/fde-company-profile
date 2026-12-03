import { clamp01 } from "./triangleReveal.utils";

const DESKTOP_MIN_WIDTH = 768;

/**
 * Fallback scroll listener for under-curtain FAQ parallax reveal when CSS Scroll-Driven Animations
 * (`animation-timeline: view()` + `animation-range: entry`) are unsupported.
 */
export function setupFaqCurtainParallaxFallback(reducedMotion: boolean): () => void {
  if (typeof window === "undefined" || reducedMotion) {
    return () => {};
  }

  const supportsScrollDriven =
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("(animation-timeline: view()) and (animation-range: entry)");

  if (supportsScrollDriven) {
    return () => {};
  }

  const wraps = Array.from(document.querySelectorAll<HTMLElement>(".faq-reveal-parallax-wrap"));
  if (wraps.length === 0) {
    return () => {};
  }

  const visibleWraps = new Set<HTMLElement>();
  let rafId = 0;

  const update = () => {
    rafId = 0;
    const vh = window.innerHeight || 1;
    const isDesktop = (window.innerWidth || DESKTOP_MIN_WIDTH) >= DESKTOP_MIN_WIDTH;
    const maxOffset = isDesktop ? 136 : 64;
    const rangePx = isDesktop ? 360 : 240;

    for (const wrap of wraps) {
      if (visibleWraps.size > 0 && !visibleWraps.has(wrap)) continue;
      const inner = wrap.querySelector<HTMLElement>(".faq-reveal-parallax-inner");
      if (!inner) continue;

      const rect = wrap.getBoundingClientRect();
      const progress = clamp01((vh - rect.top) / rangePx);
      const translateY = -(1 - progress) * maxOffset;
      const scale = 0.985 + progress * 0.015;
      const opacity = 0.25 + progress * 0.75;

      inner.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      inner.style.opacity = opacity.toFixed(3);
    }
  };

  const schedule = () => {
    if (rafId === 0) {
      rafId = window.requestAnimationFrame(update);
    }
  };

  let observer: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== "undefined") {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const target = entry.target as HTMLElement;
          if (entry.isIntersecting) {
            visibleWraps.add(target);
          } else {
            visibleWraps.delete(target);
          }
        }
        if (visibleWraps.size > 0) schedule();
      },
      { threshold: 0 }
    );
    for (const wrap of wraps) {
      observer.observe(wrap);
    }
  } else {
    for (const wrap of wraps) {
      visibleWraps.add(wrap);
    }
  }

  update();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });

  return () => {
    observer?.disconnect();
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
    }
    for (const wrap of wraps) {
      const inner = wrap.querySelector<HTMLElement>(".faq-reveal-parallax-inner");
      if (inner) {
        inner.style.transform = "";
        inner.style.opacity = "";
      }
    }
  };
}

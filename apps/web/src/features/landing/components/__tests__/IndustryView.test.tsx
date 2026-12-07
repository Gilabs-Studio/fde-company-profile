// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { IndustryView } from "../IndustryView";
import { useIndustryDetail } from "../../hooks/useIndustryDetail";
import { getIndustryDetail } from "../../utils/industries.data";
import type { IndustrySlug } from "../../types/landing.types";

vi.mock("@/i18n/routing", () => ({
  Link: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

interface MockObserverRecord {
  callback: IntersectionObserverCallback;
  targets: Set<Element>;
}

function installIntersectionObserverMock() {
  const records: MockObserverRecord[] = [];

  class MockIntersectionObserver implements IntersectionObserver {
    readonly root: Element | Document | null = null;
    readonly rootMargin = "0px";
    readonly thresholds: ReadonlyArray<number> = [0.05];
    private readonly record: MockObserverRecord;

    constructor(callback: IntersectionObserverCallback) {
      this.record = { callback, targets: new Set() };
      records.push(this.record);
    }

    observe = (target: Element) => {
      this.record.targets.add(target);
    };

    unobserve = (target: Element) => {
      this.record.targets.delete(target);
    };

    disconnect = () => {
      this.record.targets.clear();
    };

    takeRecords = (): IntersectionObserverEntry[] => [];
  }

  Object.defineProperty(window, "IntersectionObserver", {
    writable: true,
    configurable: true,
    value: MockIntersectionObserver,
  });

  const emit = (target: Element, isIntersecting: boolean, ratio = isIntersecting ? 0.5 : 0) => {
    for (const record of records) {
      if (!record.targets.has(target)) continue;
      record.callback(
        [
          {
            target,
            isIntersecting,
            intersectionRatio: ratio,
            boundingClientRect: target.getBoundingClientRect(),
            intersectionRect: target.getBoundingClientRect(),
            rootBounds: null,
            time: Date.now(),
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver
      );
    }
  };

  return { emit };
}

function IndustryHarness({
  slug = "fnb",
  isAuthenticated = false,
}: {
  slug?: IndustrySlug;
  isAuthenticated?: boolean;
}) {
  const industry = getIndustryDetail(slug);
  const state = useIndustryDetail(industry.id);
  return (
    <IndustryView
      industry={industry}
      state={state}
      isAuthenticated={isAuthenticated}
      user={isAuthenticated ? { name: "Rina Wijaya", email: "rina@gilabs.id" } : null}
    />
  );
}

function mockMatchMedia(reducedMotion: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)" ? reducedMotion : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

beforeEach(() => {
  mockMatchMedia(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
});

describe("IndustryView & useIndustryDetail", () => {
  it("renders full-bleed parallax hero without animated overlays, blur-crossfade scenarios with choreography, and boxed icon capability grid", () => {
    installIntersectionObserverMock();
    const { container } = render(<IndustryHarness slug="fnb" />);

    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toContain("Kendali penuh dari meja kasir");

    // Full-bleed hero uses existing global parallax classes with zero animated overlay elements
    const heroSection = container.querySelector("section.ind-hero-full.ind-parallax-frame");
    expect(heroSection).not.toBeNull();
    expect(heroSection?.querySelector(".ind-parallax-inner img.ind-parallax-img")).not.toBeNull();
    expect(container.querySelector(".ind-peek-card")).toBeNull();
    expect(container.querySelector(".ind-hero-word")).toBeNull();

    // Sticky left-centered scenario showcase with blur-crossfade layers + choreography overlay
    const stage = container.querySelector(".ind-scenarios-stage");
    expect(stage).not.toBeNull();
    const layers = container.querySelectorAll(".ind-curtain-layer");
    const scenarioSteps = container.querySelectorAll(".ind-scenario-step");
    expect(layers.length).toBe(3);
    expect(scenarioSteps.length).toBe(3);
    expect(layers[0].getAttribute("data-active")).toBe("true");
    expect(container.querySelector(".ind-scenarios-frame.ind-media-stage")).not.toBeNull();
    expect(container.querySelector(".ind-scenarios-frame .ind-pin-anchor")).not.toBeNull();
    expect(container.querySelector(".ind-scenarios-frame .ind-case-card")).not.toBeNull();

    // Extra capabilities minimalist boxed hairline grid with icons
    const capCells = container.querySelectorAll(".ind-cap-grid .ind-cap-cell");
    expect(capCells.length).toBe(8);
    expect(container.querySelectorAll(".ind-cap-cell .ind-cap-icon").length).toBe(8);

    // Under-curtain FAQ parallax remains intact and zero em-dashes
    expect(container.querySelector(".faq-curtain-upper")).not.toBeNull();
    expect(container.querySelector(".faq-reveal-parallax-wrap .faq-reveal-parallax-inner")).not.toBeNull();
    expect(container.textContent).not.toContain("\u2014");
  });

  it("runs stepped counting & pin choreography on scenario stage enter, auto-cycles cases, and resets on leave", () => {
    vi.useFakeTimers();
    const io = installIntersectionObserverMock();
    const { container } = render(<IndustryHarness slug="fnb" />);

    const stage = container.querySelector<HTMLElement>(".ind-scenarios-stage")!;
    const mediaStage = container.querySelector<HTMLElement>(".ind-scenarios-frame.ind-media-stage")!;
    expect(mediaStage.getAttribute("data-stage")).toBe("0");

    act(() => {
      io.emit(stage, true);
    });
    expect(mediaStage.getAttribute("data-stage")).toBe("0");

    act(() => {
      vi.advanceTimersByTime(320);
    });
    expect(mediaStage.getAttribute("data-stage")).toBe("1");

    act(() => {
      vi.advanceTimersByTime(1900);
    });
    expect(mediaStage.getAttribute("data-stage")).toBe("5");
    expect(screen.getAllByText("Audit Resep Es Kopi Susu").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("3,31 kg").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("3,34 kg").length).toBeGreaterThanOrEqual(1);

    // Auto-cycles to Case 2
    act(() => {
      vi.advanceTimersByTime(3400);
    });
    expect(mediaStage.getAttribute("data-stage")).toBe("0");

    act(() => {
      vi.advanceTimersByTime(2600);
    });
    expect(mediaStage.getAttribute("data-stage")).toBe("5");
    expect(screen.getAllByText("Audit Resep Ayam Bakar").length).toBeGreaterThanOrEqual(1);

    // Leaving viewport resets choreography to clean stage 0
    act(() => {
      io.emit(stage, false);
    });
    expect(mediaStage.getAttribute("data-stage")).toBe("0");
  });

  it("restarts and completes choreography cleanly when scrolling rapidly across scenarios while stage stays in view", () => {
    vi.useFakeTimers();
    const io = installIntersectionObserverMock();
    const { container } = render(<IndustryHarness slug="fnb" />);

    const stage = container.querySelector<HTMLElement>(".ind-scenarios-stage")!;
    const mediaStage = container.querySelector<HTMLElement>(".ind-scenarios-frame.ind-media-stage")!;
    const steps = Array.from(container.querySelectorAll<HTMLElement>(".ind-scenario-step"));
    const fnb = getIndustryDetail("fnb");

    let centeredStepIdx = 0;
    for (let i = 0; i < steps.length; i++) {
      vi.spyOn(steps[i], "getBoundingClientRect").mockImplementation(() => {
        const offset = (i - centeredStepIdx) * 900;
        return {
          top: offset,
          bottom: offset + 800,
          height: 800,
          left: 0,
          right: 600,
          width: 600,
          x: 0,
          y: offset,
          toJSON: () => ({}),
        };
      });
    }

    const scrollToStep = (idx: number) => {
      centeredStepIdx = idx;
      act(() => {
        fireEvent.scroll(window);
        vi.advanceTimersByTime(20);
      });
    };

    // Enter scenarios stage on step 0 and advance partway through choreography (stage 1)
    act(() => {
      io.emit(stage, true);
    });
    act(() => {
      vi.advanceTimersByTime(320);
    });
    expect(mediaStage.getAttribute("data-stage")).toBe("1");

    // Rapidly scroll across scenarios 0 -> 1 -> 2 -> 1 -> 2 before choreography finishes
    scrollToStep(1);
    expect(mediaStage.getAttribute("data-stage")).toBe("0");
    scrollToStep(2);
    expect(mediaStage.getAttribute("data-stage")).toBe("0");
    scrollToStep(1);
    expect(mediaStage.getAttribute("data-stage")).toBe("0");
    scrollToStep(2);
    expect(mediaStage.getAttribute("data-stage")).toBe("0");

    // Once scroll settles on scenario 2, choreography runs cleanly from 0 -> 1 -> 5
    act(() => {
      vi.advanceTimersByTime(320);
    });
    expect(mediaStage.getAttribute("data-stage")).toBe("1");

    act(() => {
      vi.advanceTimersByTime(1900);
    });
    expect(mediaStage.getAttribute("data-stage")).toBe("5");
    expect(screen.getAllByText(fnb.scenarios[2].cases[0].cardTitle).length).toBeGreaterThanOrEqual(1);
    expect(
      container.querySelectorAll(".ind-curtain-layer")[2].getAttribute("data-active")
    ).toBe("true");
  });

  it("toggles FAQ accordion panels smoothly", () => {
    installIntersectionObserverMock();
    render(<IndustryHarness slug="manufaktur" />);

    const faqBtn = screen.getByRole("button", {
      name: /Apakah sistem bisa menyesuaikan alur pabrik kami/i,
    });
    expect(faqBtn.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(faqBtn);
    expect(faqBtn.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(faqBtn);
    expect(faqBtn.getAttribute("aria-expanded")).toBe("false");
  });

  it("respects prefers-reduced-motion by rendering final populated values immediately", () => {
    mockMatchMedia(true);
    installIntersectionObserverMock();
    const { container } = render(<IndustryHarness slug="fnb" />);

    const mediaStage = container.querySelector<HTMLElement>(".ind-scenarios-frame.ind-media-stage")!;
    expect(mediaStage.getAttribute("data-stage")).toBe("5");
    expect(screen.getAllByText("3,31 kg").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("3,34 kg").length).toBeGreaterThanOrEqual(1);
  });
});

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
    readonly thresholds: ReadonlyArray<number> = [0, 0.28];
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

  const emit = (target: Element, isIntersecting: boolean, ratio = isIntersecting ? 0.6 : 0) => {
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
  it("renders minimalist two-tier hero, progressive LQIP parallax frames, zero seg buttons, and zero em-dashes", () => {
    installIntersectionObserverMock();
    const { container } = render(<IndustryHarness slug="fnb" />);

    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toContain("Kendali penuh dari meja kasir");
    expect(container.querySelector("p.ind-hero-display")?.textContent?.trim()).toBe("F&B");

    // Zero decorative badges, eyebrows, or clickable case switcher buttons
    expect(container.querySelector(".ind-result-badge")).toBeNull();
    expect(container.querySelector(".ind-seg-btn")).toBeNull();
    expect(screen.queryByText("F&B & Jaringan Restoran")).toBeNull();

    // ProgressiveImage renders instant LQIP placeholders alongside parallax frames + silk curtain bg
    expect(
      container.querySelector('.landing-root > .ind-hero-stuck-bg img[src="/images/black_silk_curtain_bg.webp"]')
    ).not.toBeNull();
    expect(container.querySelector(".faq-curtain-upper")).not.toBeNull();
    expect(container.querySelector(".faq-reveal-parallax-wrap .faq-reveal-parallax-inner")).not.toBeNull();
    expect(container.querySelectorAll(".ind-parallax-frame .ind-parallax-inner").length).toBe(4);
    expect(container.querySelectorAll(".ind-parallax-frame .progressive-img-lqip").length).toBe(4);
    expect(container.querySelectorAll(".ind-media-stage").length).toBe(4);
    expect(container.textContent).not.toContain("\u2014");
  });

  it("starts images clean on enter, steps 1-by-1 with counting numbers, auto-cycles cases, and resets on leave", () => {
    vi.useFakeTimers();
    const io = installIntersectionObserverMock();
    const { container } = render(<IndustryHarness slug="fnb" />);

    const mediaStages = Array.from(container.querySelectorAll<HTMLElement>(".ind-media-stage"));
    const mediaFrames = Array.from(container.querySelectorAll<HTMLElement>("[data-media-slot]"));
    expect(mediaStages.length).toBe(4);
    expect(mediaFrames.length).toBe(4);

    // Initially all 4 images start completely clean (stage 0)
    for (const stage of mediaStages) {
      expect(stage.getAttribute("data-stage")).toBe("0");
    }

    // Trigger Hero in view: still clean initially, then steps 1 -> 2 -> 3 -> 4 -> 5
    act(() => {
      io.emit(mediaFrames[0], true);
    });
    expect(mediaStages[0].getAttribute("data-stage")).toBe("0");

    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(mediaStages[0].getAttribute("data-stage")).toBe("1");

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(mediaStages[0].getAttribute("data-stage")).toBe("5");
    expect(screen.getAllByText("Rp42.850.000").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Rp13.710.000").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("0,4% (Terkendali)").length).toBeGreaterThanOrEqual(1);

    // Trigger Scenario 1 in view
    act(() => {
      io.emit(mediaFrames[1], true);
    });
    expect(mediaStages[1].getAttribute("data-stage")).toBe("0");

    // Advances to stage 1 (card container + cardAmount count) then stage 5 (all metrics counted + pin + status)
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(mediaStages[1].getAttribute("data-stage")).toBe("1");

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(mediaStages[1].getAttribute("data-stage")).toBe("5");
    expect(screen.getAllByText("Audit Resep Es Kopi Susu").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("184 porsi").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("3,31 kg").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("3,34 kg").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Sesuai batas toleransi").length).toBeGreaterThanOrEqual(1);

    // Hold finishes -> brief clean empty breath -> auto-cycles to Case 2 without clicking
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(mediaStages[1].getAttribute("data-stage")).toBe("0");

    act(() => {
      vi.advanceTimersByTime(2600);
    });
    expect(mediaStages[1].getAttribute("data-stage")).toBe("5");
    expect(screen.getAllByText("Audit Resep Ayam Bakar").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("23,0 kg").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("26,4 kg").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Selisih 3,4 kg terdeteksi").length).toBeGreaterThanOrEqual(1);

    // Leaving viewport resets scenario back to clean empty stage 0
    act(() => {
      io.emit(mediaFrames[1], false);
    });
    expect(mediaStages[1].getAttribute("data-stage")).toBe("0");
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

  it("respects prefers-reduced-motion by rendering final populated values immediately across all stages", () => {
    mockMatchMedia(true);
    installIntersectionObserverMock();
    const { container } = render(<IndustryHarness slug="fnb" />);

    const mediaStages = Array.from(container.querySelectorAll<HTMLElement>(".ind-media-stage"));
    expect(mediaStages.length).toBe(4);
    for (const stage of mediaStages) {
      expect(stage.getAttribute("data-stage")).toBe("5");
    }

    expect(screen.getAllByText("Rp42.850.000").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("3,31 kg").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("3,34 kg").length).toBeGreaterThanOrEqual(1);
  });
});

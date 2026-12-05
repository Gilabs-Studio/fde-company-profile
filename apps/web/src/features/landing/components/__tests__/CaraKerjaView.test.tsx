// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CaraKerjaView } from "../CaraKerjaView";
import {
  CARA_KERJA_DEMO_DESCRIPTION,
  useCaraKerjaSimulation,
} from "../../hooks/useCaraKerjaSimulation";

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

function CaraKerjaHarness({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  const simulation = useCaraKerjaSimulation();
  return (
    <CaraKerjaView
      simulation={simulation}
      isAuthenticated={isAuthenticated}
      user={isAuthenticated ? { name: "Budi Santoso", email: "budi@gilabs.id" } : null}
    />
  );
}

function mockReducedMotion(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)" ? matches : false,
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

class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | null = null;
  readonly rootMargin: string = "";
  readonly thresholds: ReadonlyArray<number> = [];
  constructor(private callback: IntersectionObserverCallback) {}
  observe(target: Element): void {
    this.callback(
      [{ isIntersecting: true, target } as IntersectionObserverEntry],
      this
    );
  }
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  mockReducedMotion(false);
  globalThis.IntersectionObserver = MockIntersectionObserver;
  vi.spyOn(window.HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
  vi.spyOn(window.HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  cleanup();
});

function flush(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe("CaraKerjaView & useCaraKerjaSimulation", () => {
  it("renders hero, editorial accordion, 3-column close, and zero em-dashes", () => {
    const { container } = render(<CaraKerjaHarness />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Kirim kebutuhan bisnis Anda. Kami bangun sampai siap pakai.",
      })
    ).toBeTruthy();

    const primaryNav = screen.getByRole("navigation", { name: "Navigasi Utama" });
    const activeLink = primaryNav.querySelector('a[href="/cara-kerja"]');
    expect(activeLink?.getAttribute("aria-current")).toBe("page");

    expect(screen.getByRole("button", { name: "Isi Formulir" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Atur Prioritas" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Pantau Progres" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Terima Kode" })).toBeTruthy();

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Bangun sistem sendiri tanpa risiko terkunci di vendor.",
      })
    ).toBeTruthy();

    const section3 = container.querySelector('[aria-labelledby="kepastian-kerja-heading"]');
    expect(section3).not.toBeNull();
    expect(section3?.className).not.toContain("border-t");

    // Hero background stays fixed at the .landing-root level outside .ck-hero
    const stuckBg = container.querySelector(".landing-root > .ck-hero-stuck-bg");
    expect(stuckBg?.className).toContain("fixed");
    expect(container.querySelector(".ck-hero .ck-hero-stuck-bg")).toBeNull();

    // Under-curtain FAQ parallax structure sits below the white editorial curtain sheet
    expect(container.querySelector(".faq-curtain-upper")).not.toBeNull();
    expect(
      container.querySelector("#faq-cara-kerja.faq-reveal-parallax-wrap .faq-reveal-parallax-inner")
    ).not.toBeNull();

    const faqBtn = screen.getByRole("button", {
      name: /Apakah saya harus menyiapkan spesifikasi teknis yang detail/i,
    });
    expect(faqBtn.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(faqBtn);
    expect(faqBtn.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(faqBtn);
    expect(faqBtn.getAttribute("aria-expanded")).toBe("false");

    // Section 2 header lives inside the sticky stage so there is no empty gap above the split
    const stage = container.querySelector(".ck-walkthrough-stage");
    expect(stage?.querySelector("#simulasi-portal-heading")).not.toBeNull();

    expect(container.textContent).not.toContain("\u2014");
  });

  it("uses WorkShowcase assets, cycles images on interval, and plays video only on hover", () => {
    const { container } = render(<CaraKerjaHarness />);

    const showcase = container.querySelector(".ck-hero-showcase");
    expect(showcase).not.toBeNull();
    const items = container.querySelectorAll(".ck-hero-stack-item");
    expect(items.length).toBe(3);
    expect(items[0]?.getAttribute("data-slot")).toBe("center");
    expect(items[1]?.getAttribute("data-slot")).toBe("top");
    expect(items[2]?.getAttribute("data-slot")).toBe("bottom");

    expect(items[0]?.querySelector('img[src="/images/showcase/work/custom-software.webp"]')).not.toBeNull();
    expect(items[1]?.querySelector('img[src="/images/showcase/work/ai.webp"]')).not.toBeNull();
    expect(items[2]?.querySelector('img[src="/images/showcase/work/website.webp"]')).not.toBeNull();

    expect(container.querySelector(".work-orbit-badge-title")).toBeNull();
    expect(container.querySelector(".work-orbit-badge-cta")).toBeNull();
    expect(container.querySelector(".work-orbit-item")).toBeNull();

    // Before hover: all videos stay idle with no src attached
    const videos = container.querySelectorAll<HTMLVideoElement>(".ck-hero-stack-item video");
    expect(videos.length).toBe(3);
    expect(Array.from(videos).every((v) => !v.getAttribute("src") && v.dataset.playing === "false")).toBe(true);

    // Interval advances still images without starting video (3s transition interval)
    flush(3100);
    expect(container.querySelectorAll(".ck-hero-stack-item")[1]?.getAttribute("data-slot")).toBe("center");
    expect(Array.from(videos).every((v) => !v.getAttribute("src") && v.dataset.playing === "false")).toBe(true);

    // Hovering attaches src and starts video only on the active card
    if (showcase) {
      fireEvent.pointerEnter(showcase);
    }
    expect(videos[1]?.getAttribute("src")).toContain("ai.webm");
    expect(videos[0]?.getAttribute("src")).toBeNull();
    expect(videos[2]?.getAttribute("src")).toBeNull();

    if (showcase) {
      fireEvent.pointerLeave(showcase);
    }
    expect(videos[1]?.dataset.playing).toBe("false");

    // Clicking a peeking card promotes it to center
    const webBtn = screen.getByRole("button", { name: "Tampilkan Website & Digital Experience" });
    fireEvent.click(webBtn);
    expect(container.querySelectorAll(".ck-hero-stack-item")[2]?.getAttribute("data-slot")).toBe("center");
  });

  it("places the scroll cue at the bottom center of the hero", () => {
    const { container } = render(<CaraKerjaHarness />);
    const hero = container.querySelector(".ck-hero");
    const cueWrap = hero?.querySelector(":scope > .ck-hero-cue-wrap");
    expect(cueWrap).not.toBeNull();
    expect(cueWrap?.querySelector("button.ck-hero-down")).not.toBeNull();
    expect(hero?.querySelectorAll("button.ck-hero-down").length).toBe(1);
  });

  it("removes progress dots and pause control, and keeps the dashboard mockup read-only", () => {
    const { container } = render(<CaraKerjaHarness />);

    expect(screen.queryByRole("button", { name: /jeda|putar/i })).toBeNull();
    expect(container.querySelector(".ck-step-dot-btn")).toBeNull();
    expect(container.querySelector(".ck-stage-utility")).toBeNull();

    const frame = container.querySelector(".ck-dashboard-frame");
    expect(frame).not.toBeNull();
    expect(frame?.querySelectorAll("button, a, input, select, textarea").length).toBe(0);
  });

  it("types the description, then presses each target before the UI reacts", () => {
    const { container } = render(<CaraKerjaHarness />);

    flush(2700);
    expect(screen.getByText(CARA_KERJA_DEMO_DESCRIPTION)).toBeTruthy();

    // Cursor presses "Tambah Fitur" first, the new feature appears only after release
    flush(1100);
    const addBtn = container.querySelector('[data-sim-target="form-add-feature"]');
    expect(addBtn?.getAttribute("data-sim-pressed")).toBe("true");
    expect(screen.queryByText("3. Laporan Laba Rugi")).toBeNull();

    flush(300);
    expect(screen.getByText("3. Laporan Laba Rugi")).toBeTruthy();
    expect(addBtn?.getAttribute("data-sim-pressed")).toBe("false");

    flush(1500);
    const modern = container.querySelector('[data-sim-target="form-style-modern"]');
    expect(modern?.className).toContain("border-primary");

    flush(1500);
    expect(screen.getByText("Terkirim")).toBeTruthy();
  });

  it("lands the cursor on the measured center of the target element", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element
    ) {
      const base = { right: 0, bottom: 0, x: 0, y: 0, toJSON: () => ({}) };
      if (this.classList.contains("ck-dashboard-frame")) {
        return { ...base, left: 100, top: 50, width: 600, height: 400 } as DOMRect;
      }
      if (this.getAttribute("data-sim-target") === "form-desc") {
        return { ...base, left: 200, top: 100, width: 80, height: 30 } as DOMRect;
      }
      return { ...base, left: 0, top: 0, width: 0, height: 0 } as DOMRect;
    });

    const { container } = render(<CaraKerjaHarness />);
    const frame = container.querySelector<HTMLElement>(".ck-dashboard-frame");
    expect(frame?.style.getPropertyValue("--ck-cur-x")).toBe("140px");
    expect(frame?.style.getPropertyValue("--ck-cur-y")).toBe("65px");
  });

  it("switches across all 4 steps via the editorial accordion", () => {
    render(<CaraKerjaHarness />);

    fireEvent.click(screen.getByRole("button", { name: "Atur Prioritas" }));
    expect(screen.getByText("Slot Pengerjaan")).toBeTruthy();
    expect(screen.getByText("Menunggu perkiraan FDE")).toBeTruthy();
    flush(1400);
    expect(screen.queryByText("Menunggu perkiraan FDE")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Pantau Progres" }));
    expect(screen.getByText("1/3 fitur selesai")).toBeTruthy();
    flush(1800);
    expect(screen.getByText("H1-04")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Terima Kode" }));
    expect(screen.getByText("kasir-inventori-v1.0.0.zip")).toBeTruthy();
    flush(1700);
    flush(1700);
    expect(screen.getByText("kasir.nusantararetail.id · v1.0.0")).toBeTruthy();
  });

  it("renders populated static state immediately when prefers-reduced-motion is enabled", () => {
    mockReducedMotion(true);
    render(<CaraKerjaHarness />);

    expect(screen.getByText(CARA_KERJA_DEMO_DESCRIPTION)).toBeTruthy();
    expect(screen.getByText("3. Laporan Laba Rugi")).toBeTruthy();
    expect(screen.getByText("Terkirim")).toBeTruthy();
  });
});

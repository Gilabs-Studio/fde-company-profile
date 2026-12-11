// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AboutUsView } from "../AboutUsView";
import { useAboutUsPage } from "../../hooks/useAboutUsPage";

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

function AboutUsHarness({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  const state = useAboutUsPage();
  return (
    <AboutUsView
      state={state}
      isAuthenticated={isAuthenticated}
      user={isAuthenticated ? { name: "Rina Wijaya", email: "rina@gilabs.id" } : null}
    />
  );
}

/**
 * Counts typographic font elements inside a block: headings (h1-h3), paragraphs (p),
 * and standalone links/buttons (excluding inline links nested inside a paragraph).
 */
function countBlockFontElements(container: HTMLElement): number {
  const candidates = Array.from(container.querySelectorAll<HTMLElement>("h1, h2, h3, p, a, button"));
  return candidates.filter((el) => {
    if ((el.tagName === "A" || el.tagName === "BUTTON") && el.closest("p")) {
      return false;
    }
    return true;
  }).length;
}

beforeEach(() => {
  mockMatchMedia(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  cleanup();
});

describe("AboutUsView & useAboutUsPage", () => {
  it("renders Indonesian navbar labels, transparent header surface, German asymmetric layouts, and <= 3 font elements per section/beat", () => {
    const { container } = render(<AboutUsHarness />);

    const header = container.querySelector<HTMLElement>("header");
    expect(header?.getAttribute("data-surface")).toBe("hero");

    const primaryNav = screen.getByRole("navigation", { name: "Navigasi Utama" });
    const navLinks = Array.from(primaryNav.querySelectorAll("a.landing-nav-link"));
    expect(navLinks.map((el) => el.textContent?.trim())).toEqual([
      "Cara Kerja",
      "Industri",
      "Studi Kasus",
      "Harga",
      "Tentang Kami",
      "Masuk",
    ]);

    const activeNavLinks = Array.from(
      container.querySelectorAll<HTMLAnchorElement>('header a[href="/about-us"][aria-current="page"]')
    );
    expect(activeNavLinks.length).toBeGreaterThanOrEqual(1);

    const heroSection = container.querySelector<HTMLElement>("#tentang-hero");
    const ctaSection = container.querySelector<HTMLElement>("#mulai");
    const beats = Array.from(container.querySelectorAll<HTMLElement>("article.about-story-beat"));

    expect(heroSection).not.toBeNull();
    expect(ctaSection).not.toBeNull();
    expect(beats.length).toBe(3);

    expect(countBlockFontElements(heroSection!)).toBeLessThanOrEqual(3);
    expect(countBlockFontElements(ctaSection!)).toBeLessThanOrEqual(3);
    for (const beat of beats) {
      expect(countBlockFontElements(beat)).toBeLessThanOrEqual(3);
      expect(beat.querySelector("h2.landing-title-grid2")).not.toBeNull();
    }

    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.className).toContain("landing-title-hero");
    expect(h1.textContent).toBe("Software bisnis yang rapi, aman, dan siap pakai.");
    expect(container.textContent).toContain("PT Griya Innovations Labs");
    expect(container.textContent).toContain("Semarang");
    expect(container.textContent).toContain("vibe coding");
    expect(container.textContent).toContain("Kode sumber dan server sepenuhnya milik Anda.");
    expect(container.textContent).toContain("hello@gilabs.id");
    expect(container.textContent).not.toContain("Cepat dibangun.");
    expect(container.textContent).not.toContain("Bukan sekadar cepat jadi.");
    expect(container.textContent).not.toContain("\u2014");
  });

  it("uses fetchpriority=high without loading=lazy on the expanding background image", () => {
    const { container } = render(<AboutUsHarness />);

    const bgImg = container.querySelector<HTMLImageElement>('img[src="/images/about/hero-craft.webp"]');
    expect(bgImg).not.toBeNull();
    expect(bgImg?.getAttribute("fetchpriority")).toBe("high");
    expect(bgImg?.getAttribute("loading")).toBeNull();
    expect(container.querySelectorAll(".about-story-img-wrap .progressive-img-lqip").length).toBe(1);
  });

  it("keeps navbar transparent while scrolling, expands image frame, and fades story beats sequentially", () => {
    vi.useFakeTimers();
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb: FrameRequestCallback) =>
      window.setTimeout(() => cb(performance.now()), 16)
    );
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id: number) => {
      window.clearTimeout(id);
    });

    const { container } = render(<AboutUsHarness />);

    const header = container.querySelector<HTMLElement>("header")!;
    const track = container.querySelector<HTMLElement>(".about-story-track")!;
    const frame = container.querySelector<HTMLElement>(".about-story-frame")!;
    const scrim = container.querySelector<HTMLElement>(".about-story-scrim")!;
    const beats = Array.from(container.querySelectorAll<HTMLElement>(".about-story-beat"));

    Object.defineProperty(window, "innerHeight", { writable: true, configurable: true, value: 800 });
    Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: 1280 });
    Object.defineProperty(track, "offsetHeight", { configurable: true, value: 3360 }); // scrollable = 2560

    const simulateProgress = (p: number) => {
      const top = -p * 2560;
      Object.defineProperty(window, "scrollY", { writable: true, configurable: true, value: Math.round(p * 2560) });
      vi.spyOn(track, "getBoundingClientRect").mockReturnValue({
        top,
        bottom: top + 3360,
        left: 0,
        right: 1280,
        width: 1280,
        height: 3360,
        x: 0,
        y: top,
        toJSON: () => ({}),
      });
      act(() => {
        fireEvent.scroll(window);
        vi.advanceTimersByTime(20);
      });
    };

    simulateProgress(0);
    expect(header.getAttribute("data-surface")).toBe("hero");
    expect(parseFloat(frame.style.getPropertyValue("--about-radius"))).toBeGreaterThan(10);
    expect(parseFloat(scrim.style.getPropertyValue("--about-scrim-opacity"))).toBeLessThan(0.25);
    expect(parseFloat(beats[0].style.getPropertyValue("--beat-opacity"))).toBe(0);

    simulateProgress(0.36);
    expect(header.getAttribute("data-surface")).toBe("hero");
    expect(frame.style.getPropertyValue("--about-inset-x")).toBe("0.00%");
    expect(frame.style.getPropertyValue("--about-inset-y")).toBe("0.00%");
    expect(frame.style.getPropertyValue("--about-radius")).toBe("0.00px");
    expect(parseFloat(scrim.style.getPropertyValue("--about-scrim-opacity"))).toBeGreaterThan(0.8);
    expect(parseFloat(beats[0].style.getPropertyValue("--beat-opacity"))).toBe(1);
    expect(beats[0].getAttribute("data-active")).toBe("true");
    expect(parseFloat(beats[1].style.getPropertyValue("--beat-opacity"))).toBe(0);

    simulateProgress(0.62);
    expect(header.getAttribute("data-surface")).toBe("hero");
    expect(parseFloat(beats[0].style.getPropertyValue("--beat-opacity"))).toBe(0);
    expect(parseFloat(beats[1].style.getPropertyValue("--beat-opacity"))).toBe(1);
    expect(beats[1].getAttribute("data-active")).toBe("true");

    simulateProgress(0.9);
    expect(header.getAttribute("data-surface")).toBe("hero");
    expect(parseFloat(beats[1].style.getPropertyValue("--beat-opacity"))).toBe(0);
    expect(parseFloat(beats[2].style.getPropertyValue("--beat-opacity"))).toBe(1);
    expect(beats[2].getAttribute("data-active")).toBe("true");
  });

  it("switches closing CTA based on auth state and respects prefers-reduced-motion", () => {
    mockMatchMedia(true);
    const { container, unmount } = render(<AboutUsHarness isAuthenticated={false} />);

    const track = container.querySelector<HTMLElement>(".about-story-track");
    expect(track?.getAttribute("data-reduced-motion")).toBe("true");

    const guestCta = container.querySelector<HTMLAnchorElement>('#mulai a[href="/signup"]');
    expect(guestCta).not.toBeNull();
    expect(guestCta?.textContent).toContain("Mulai berlangganan");

    unmount();

    const authRender = render(<AboutUsHarness isAuthenticated={true} />);
    const authCta = authRender.container.querySelector<HTMLAnchorElement>('#mulai a[href="/dashboard"]');
    expect(authCta).not.toBeNull();
    expect(authCta?.textContent).toContain("Buka Dashboard");
  });
});

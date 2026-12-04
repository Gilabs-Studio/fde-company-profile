// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  capturePageVisualSnapshot,
  clearPageVisualSnapshot,
  isLandingRoute,
  normalizePathname,
  shouldAnimateLandingTransition,
} from "./landingTransition.utils";

describe("landingTransition.utils", () => {
  it("normalizes pathnames by stripping query strings, hashes, and trailing slashes", () => {
    expect(normalizePathname("/")).toBe("/");
    expect(normalizePathname("/cara-kerja/")).toBe("/cara-kerja");
    expect(normalizePathname("/industry/fnb?ref=hero#top")).toBe("/industry/fnb");
    expect(normalizePathname(null)).toBe("/");
  });

  it("identifies landing routes accurately", () => {
    expect(isLandingRoute("/")).toBe(true);
    expect(isLandingRoute("/cara-kerja")).toBe(true);
    expect(isLandingRoute("/industry")).toBe(true);
    expect(isLandingRoute("/industry/fnb")).toBe(true);
    expect(isLandingRoute("/about-us")).toBe(true);
    expect(isLandingRoute("/pricing")).toBe(true);
    expect(isLandingRoute("/terms")).toBe(true);
    expect(isLandingRoute("/privacy")).toBe(true);
    expect(isLandingRoute("/checkout")).toBe(true);

    expect(isLandingRoute("/dashboard")).toBe(false);
    expect(isLandingRoute("/workspace")).toBe(false);
    expect(isLandingRoute("/requests")).toBe(false);
  });

  it("decides when to animate transitions between landing and portal routes", () => {
    // Landing -> Cara Kerja
    expect(shouldAnimateLandingTransition("/", "/cara-kerja")).toEqual({
      animate: true,
      targetPath: "/cara-kerja",
      resolvedHref: "/cara-kerja",
    });

    // Cara Kerja -> Industry detail
    expect(shouldAnimateLandingTransition("/cara-kerja", "/industry/fnb")).toEqual({
      animate: true,
      targetPath: "/industry/fnb",
      resolvedHref: "/industry/fnb",
    });

    // Landing -> Sign up with query
    expect(shouldAnimateLandingTransition("/", "/signup?plan=growth")).toEqual({
      animate: true,
      targetPath: "/signup",
      resolvedHref: "/signup?plan=growth",
    });

    // Portal -> Portal should NOT trigger landing curtain
    expect(shouldAnimateLandingTransition("/dashboard", "/workspace").animate).toBe(false);

    // Same route or hash links should NOT trigger transition
    expect(shouldAnimateLandingTransition("/", "#harga").animate).toBe(false);
    expect(shouldAnimateLandingTransition("/cara-kerja", "/cara-kerja").animate).toBe(false);
    expect(shouldAnimateLandingTransition("/cara-kerja", "/cara-kerja#faq").animate).toBe(false);

    // Mailto / external links should NOT trigger transition
    expect(shouldAnimateLandingTransition("/", "mailto:hello@gilabs.id").animate).toBe(false);
    expect(shouldAnimateLandingTransition("/", "https://example.com").animate).toBe(false);
  });

  it("captures a clean DOM freeze-frame without duplicate IDs or overlay canvases", () => {
    const source = document.createElement("div");
    source.id = "root-source";
    source.innerHTML = `
      <section id="hero-sec">
        <h1>Halo GiLabs</h1>
        <canvas class="triangle-ring-canvas"></canvas>
      </section>
    `;

    const scroller = document.createElement("div");
    const captured = capturePageVisualSnapshot(source, scroller);

    expect(captured).toBe(true);
    expect(scroller.textContent).toContain("Halo GiLabs");
    expect(scroller.querySelectorAll("[id]").length).toBe(0);
    expect(scroller.querySelectorAll("canvas").length).toBe(0);

    clearPageVisualSnapshot(scroller);
    expect(scroller.childElementCount).toBe(0);
  });
});

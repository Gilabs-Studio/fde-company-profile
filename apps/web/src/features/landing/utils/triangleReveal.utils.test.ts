import { describe, expect, it } from "vitest";
import {
  buildTriangleGrid,
  clamp01,
  computeHeroTimeline,
  computeTriangleClipPath,
  smoothstep,
} from "./triangleReveal.utils";

describe("triangleReveal.utils", () => {
  it("clamps and smoothsteps values monotonically", () => {
    expect(clamp01(-0.5)).toBe(0);
    expect(clamp01(0.42)).toBe(0.42);
    expect(clamp01(1.8)).toBe(1);
    expect(clamp01(Number.NaN)).toBe(0);

    expect(smoothstep(0.2, 0.8, 0.1)).toBe(0);
    expect(smoothstep(0.2, 0.8, 0.5)).toBeCloseTo(0.5, 5);
    expect(smoothstep(0.2, 0.8, 0.9)).toBe(1);
  });

  it("computes hero exit, subtle video zoom, and 2 sequential description fades", () => {
    const start = computeHeroTimeline(0, 0);
    expect(start.videoScale).toBe(1);
    expect(start.heroExitY).toBe(0);
    expect(start.heroExitOpacity).toBe(1);
    expect(start.heroHidden).toBe(false);
    expect(start.descriptions[0].opacity).toBe(0);

    // Phase 1: hero moves upward and fades out while video slightly zooms
    const midHeroExit = computeHeroTimeline(0.09, 0);
    expect(midHeroExit.heroExitY).toBeLessThan(0);
    expect(midHeroExit.heroExitOpacity).toBeGreaterThan(0);
    expect(midHeroExit.heroExitOpacity).toBeLessThan(1);
    expect(midHeroExit.videoScale).toBeGreaterThan(1);

    // Phase 2: 2 sequential descriptions fade in/out one at a time at the same fixed Y position
    const desc1Peak = computeHeroTimeline(0.34, 0);
    expect(desc1Peak.heroHidden).toBe(true);
    expect(desc1Peak.descriptions[0].opacity).toBeGreaterThan(0.9);
    expect(desc1Peak.descriptions[1].opacity).toBe(0);

    const desc2Peak = computeHeroTimeline(0.71, 0);
    expect(desc2Peak.descriptions[0].opacity).toBe(0);
    expect(desc2Peak.descriptions[1].opacity).toBeGreaterThan(0.9);

    // Pre-reveal shimmer ramps up right before triangle opening starts
    const endDesc = computeHeroTimeline(1, 0);
    expect(endDesc.descriptions[1].opacity).toBe(0);
    expect(endDesc.preRevealShimmer).toBe(1);
    expect(endDesc.videoScale).toBeCloseTo(1.18, 2);
  });

  it("builds a full-viewport equilateral triangle grid and progressive SVG path clip-path", () => {
    const grid = buildTriangleGrid(1280, 800);
    expect(grid.cells.length).toBeGreaterThan(200);

    expect(computeTriangleClipPath(grid, 0)).toBe("polygon(50% 50%, 50% 50%, 50% 50%)");
    expect(computeTriangleClipPath(grid, 1)).toBe("none");

    const earlyClip = computeTriangleClipPath(grid, 0.15);
    const midClip = computeTriangleClipPath(grid, 0.55);

    expect(earlyClip.startsWith('path("M ')).toBe(true);
    expect(midClip.startsWith('path("M ')).toBe(true);
    expect(midClip.length).toBeGreaterThan(earlyClip.length);
  });
});

import { describe, expect, it } from "vitest";
import {
  buildTriangleGrid,
  clamp01,
  computeHeroTimeline,
  computeRevealStretch,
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

  it("computes hero exit, subtle video zoom, and single description fade", () => {
    const start = computeHeroTimeline(0, 0);
    expect(start.videoScale).toBe(1);
    expect(start.heroExitY).toBe(0);
    expect(start.heroExitOpacity).toBe(1);
    expect(start.heroHidden).toBe(false);
    expect(start.descriptions).toHaveLength(1);
    expect(start.descriptions[0].opacity).toBe(0);

    // Phase 1: hero moves upward and fades out while video slightly zooms
    const midHeroExit = computeHeroTimeline(0.09, 0);
    expect(midHeroExit.heroExitY).toBeLessThan(0);
    expect(midHeroExit.heroExitOpacity).toBeGreaterThan(0);
    expect(midHeroExit.heroExitOpacity).toBeLessThan(1);
    expect(midHeroExit.videoScale).toBeGreaterThan(1);

    // Phase 2: single description fades in and holds at the fixed Y position
    const descPeak = computeHeroTimeline(0.53, 0);
    expect(descPeak.heroHidden).toBe(true);
    expect(descPeak.descriptions[0].opacity).toBeGreaterThan(0.9);

    // Pre-reveal shimmer ramps up right before triangle opening starts
    const endDesc = computeHeroTimeline(1, 0);
    expect(endDesc.descriptions[0].opacity).toBe(0);
    expect(endDesc.preRevealShimmer).toBe(1);
    expect(endDesc.videoScale).toBeCloseTo(1.18, 2);
  });

  it("builds a full-viewport abstract warped square grid and progressive SVG path clip-path", () => {
    const grid = buildTriangleGrid(1280, 800);
    expect(grid.cells.length).toBeGreaterThan(200);

    const sampleCell = grid.cells[Math.floor(grid.cells.length / 2)];
    expect(sampleCell).toBeDefined();
    expect(typeof sampleCell.p3x).toBe("number");
    expect(typeof sampleCell.p3y).toBe("number");
    // Warped grid vertices should not be strictly axis-aligned
    expect(sampleCell.p0y).not.toBe(sampleCell.p1y);

    expect(computeTriangleClipPath(grid, 0)).toBe("polygon(50% 50%, 50% 50%, 50% 50%)");
    expect(computeTriangleClipPath(grid, 1)).toBe("none");

    const earlyClip = computeTriangleClipPath(grid, 0.15);
    const midClip = computeTriangleClipPath(grid, 0.55);

    expect(earlyClip.startsWith('path("M ')).toBe(true);
    expect(midClip.startsWith('path("M ')).toBe(true);
    expect(midClip.length).toBeGreaterThan(earlyClip.length);
  });

  it("computes simple reveal stretching that peaks mid-reveal and settles to zero at completion", () => {
    expect(computeRevealStretch(0)).toBe(0);
    expect(computeRevealStretch(0.45)).toBeGreaterThan(0.95);
    expect(computeRevealStretch(0.9)).toBeGreaterThan(0);
    expect(computeRevealStretch(0.9)).toBeLessThan(0.5);
    expect(computeRevealStretch(1)).toBe(0);
  });
});

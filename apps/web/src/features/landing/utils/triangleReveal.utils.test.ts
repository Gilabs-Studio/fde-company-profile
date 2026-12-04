import { describe, expect, it, vi } from "vitest";
import {
  buildTriangleGrid,
  clamp01,
  computeHeroTimeline,
  computeRevealStretch,
  computeTriangleClipPath,
  drawTriangleCurtainMask,
  drawTriangleTransitionCover,
  drawTriangleTransitionGrid,
  drawTriangleTransitionReveal,
  extractClipPathData,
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

  it("extracts SVG path data from clip-path strings and draws cover/reveal curtain masks", () => {
    const grid = buildTriangleGrid(640, 480);
    const midClip = computeTriangleClipPath(grid, 0.5);
    const extracted = extractClipPathData(midClip);

    expect(extracted).not.toBeNull();
    expect(extracted?.startsWith("M ")).toBe(true);
    expect(extractClipPathData("none")).toBeNull();
    expect(extractClipPathData("polygon(50% 50%, 50% 50%, 50% 50%)")).toBeNull();

    const mockCtx = {
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      globalAlpha: 1,
      globalCompositeOperation: "source-over",
    } as unknown as CanvasRenderingContext2D;

    // Cover at progress 0 clears only
    drawTriangleCurtainMask(mockCtx, grid, "black", 0, "cover");
    expect(mockCtx.clearRect).toHaveBeenCalledWith(0, 0, 640, 480);
    expect(mockCtx.fillRect).not.toHaveBeenCalled();

    // Cover at progress 1 fills full viewport
    drawTriangleCurtainMask(mockCtx, grid, "black", 1, "cover");
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, 640, 480);

    // Reveal at progress 0.5 fills backdrop and punches out opened quads
    (mockCtx.fillRect as ReturnType<typeof vi.fn>).mockClear();
    drawTriangleCurtainMask(mockCtx, grid, "black", 0.5, "reveal");
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, 640, 480);
    expect(mockCtx.fill).toHaveBeenCalled();

    // Stage 1: Grid intro renders wireframe strokes only without filling black veil
    const palette = {
      white: "white",
      silver: "silver",
      charcoal: "dimgray",
      red: "red",
      green: "lime",
      blue: "blue",
    };
    (mockCtx.fillRect as ReturnType<typeof vi.fn>).mockClear();
    (mockCtx.stroke as ReturnType<typeof vi.fn>).mockClear();
    drawTriangleTransitionGrid(mockCtx, grid, palette, 0.8, 0.5);
    expect(mockCtx.fillRect).not.toHaveBeenCalled();
    expect(mockCtx.stroke).toHaveBeenCalled();

    // Stage 2: Cover wave renders mosaic + ring in one clearRect pass
    (mockCtx.clearRect as ReturnType<typeof vi.fn>).mockClear();
    drawTriangleTransitionCover(mockCtx, grid, "black", palette, 0.45, 0.1, 0.9);
    expect(mockCtx.clearRect).toHaveBeenCalledTimes(1);

    // Stage 3: Single-canvas reveal draws curtain and mosaic frontier in one clearRect pass
    (mockCtx.clearRect as ReturnType<typeof vi.fn>).mockClear();
    drawTriangleTransitionReveal(mockCtx, grid, "black", palette, 0.45, 1.2, 0.15);
    expect(mockCtx.clearRect).toHaveBeenCalledTimes(1);
    expect(mockCtx.stroke).toHaveBeenCalled();
  });
});

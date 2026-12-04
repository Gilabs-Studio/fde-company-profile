export interface TriangleCell {
  row: number;
  col: number;
  cx: number;
  cy: number;
  p0x: number;
  p0y: number;
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  p3x: number;
  p3y: number;
  dist: number;
  openAt: number;
  tone: number;
  glitchSeed: number;
}

export interface TriangleGrid {
  width: number;
  height: number;
  cellSize: number;
  cols: number;
  rows: number;
  cells: TriangleCell[];
}

export interface TrianglePalette {
  white: string;
  silver: string;
  charcoal: string;
  red: string;
  green: string;
  blue: string;
}

export interface DescriptionFrameState {
  opacity: number;
  blurPx: number;
  scale: number;
}

export interface HeroTimelineState {
  videoScale: number;
  heroExitY: number;
  heroExitOpacity: number;
  heroExitBlurPx: number;
  heroHidden: boolean;
  cueOpacity: number;
  cueHidden: boolean;
  descriptions: [DescriptionFrameState];
  preRevealShimmer: number;
}

export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function hash2D(row: number, col: number): number {
  const n = Math.sin(row * 127.1 + col * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function computeDescriptionSlice(
  progress: number,
  start: number,
  end: number
): DescriptionFrameState {
  if (progress <= start || progress >= end) {
    return { opacity: 0, blurPx: 10, scale: 0.985 };
  }
  const span = end - start;
  const fadeInEnd = start + span * 0.28;
  const fadeOutStart = start + span * 0.7;

  const fadeIn = smoothstep(start, fadeInEnd, progress);
  const fadeOut = 1 - smoothstep(fadeOutStart, end, progress);
  const opacity = clamp01(fadeIn * fadeOut);
  const blurPx = (1 - opacity) * 10;
  const scale = 0.985 + opacity * 0.015;

  return { opacity, blurPx, scale };
}

export function computeHeroTimeline(
  heroDescProgress: number,
  revealProgress: number
): HeroTimelineState {
  const p = clamp01(heroDescProgress);
  const r = clamp01(revealProgress);

  const heroExit = smoothstep(0.0, 0.18, p);
  const cueExit = smoothstep(0.0, 0.08, p);

  const videoScale = 1 + smoothstep(0, 1, p) * 0.18 + smoothstep(0, 0.75, r) * 0.06;

  return {
    videoScale,
    heroExitY: heroExit === 0 ? 0 : -96 * heroExit,
    heroExitOpacity: 1 - heroExit,
    heroExitBlurPx: 8 * heroExit,
    heroHidden: heroExit >= 0.99,
    cueOpacity: 1 - cueExit,
    cueHidden: cueExit >= 0.99,
    descriptions: [computeDescriptionSlice(p, 0.16, 0.90)],
    preRevealShimmer: smoothstep(0.87, 1.0, p),
  };
}

export function computeRevealStretch(revealProgress: number): number {
  const p = clamp01(revealProgress);
  if (p <= 0.002 || p >= 0.992) return 0;
  const engage = smoothstep(0.01, 0.24, p);
  const release = 1 - smoothstep(0.72, 0.99, p);
  return clamp01(engage * release);
}

function stretchPoint(
  x: number,
  y: number,
  centerX: number,
  centerY: number,
  stretch: number
): { x: number; y: number } {
  if (stretch <= 0.001) return { x, y };
  return {
    x: centerX + (x - centerX) * (1 + stretch * 0.035),
    y: centerY + (y - centerY) * (1 + stretch * 0.075),
  };
}

function warpGridVertex(
  bx: number,
  by: number,
  centerX: number,
  centerY: number,
  halfW: number,
  halfH: number,
  cellSize: number
): { x: number; y: number } {
  const nx = (bx - centerX) / Math.max(1, halfW);
  const ny = (by - centerY) / Math.max(1, halfH);

  // Multi-harmonic wave field producing organic crumpled/folded square contours
  const amp = cellSize * 0.34;
  const foldA = Math.sin(nx * 3.1 + ny * 2.2 + 0.6) * Math.cos(ny * 2.7 - nx * 1.4);
  const foldB = Math.sin(nx * 5.3 - ny * 4.1 + 1.9) * 0.42;
  const foldC = Math.cos(nx * 2.6 - ny * 3.3 + 1.1) * Math.sin(nx * 1.8 + ny * 2.9);
  const foldD = Math.cos(nx * 2.0 + ny * 4.8 - 0.8) * 0.42;

  return {
    x: bx + amp * (foldA * 0.9 + foldB * 0.55),
    y: by + amp * (foldC * 0.9 + foldD * 0.55),
  };
}

export function buildTriangleGrid(width: number, height: number): TriangleGrid {
  const safeWidth = Math.max(1, Math.round(width));
  const safeHeight = Math.max(1, Math.round(height));
  const cellSize = safeWidth < 640 ? 34 : safeWidth < 1024 ? 42 : 48;

  const cols = Math.ceil(safeWidth / cellSize) + 2;
  const rows = Math.ceil(safeHeight / cellSize) + 2;
  const startX = (safeWidth - cols * cellSize) / 2;
  const startY = (safeHeight - rows * cellSize) / 2;
  const centerX = safeWidth / 2;
  const centerY = safeHeight / 2;
  const halfW = safeWidth * 0.5 + cellSize;
  const halfH = safeHeight * 0.5 + cellSize;
  const maxRadius = Math.hypot(halfW, halfH);

  // Precompute shared warped vertices so adjacent quads connect seamlessly
  const vertices: Array<Array<{ x: number; y: number }>> = [];
  for (let row = 0; row <= rows; row++) {
    const rowVerts: Array<{ x: number; y: number }> = [];
    const by = startY + row * cellSize;
    for (let col = 0; col <= cols; col++) {
      const bx = startX + col * cellSize;
      rowVerts.push(warpGridVertex(bx, by, centerX, centerY, halfW, halfH, cellSize));
    }
    vertices.push(rowVerts);
  }

  const cells: TriangleCell[] = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const p0 = vertices[row][col];
      const p1 = vertices[row][col + 1];
      const p2 = vertices[row + 1][col + 1];
      const p3 = vertices[row + 1][col];

      const cx = (p0.x + p1.x + p2.x + p3.x) / 4;
      const cy = (p0.y + p1.y + p2.y + p3.y) / 4;

      const chebyshev = Math.max(
        Math.abs(cx - centerX) / Math.max(1, halfW),
        Math.abs(cy - centerY) / Math.max(1, halfH)
      );
      const euclid = Math.hypot(cx - centerX, cy - centerY) / Math.max(1, maxRadius);
      // Blended square-radial distance creates an abstract warped square opening frontier
      const dist = clamp01(chebyshev * 0.62 + euclid * 0.38);

      const noise = hash2D(row, col);
      const tone = hash2D(row + 37, col - 19);
      const glitchSeed = hash2D(row - 73, col + 53);

      const openAt = dist * 0.86 + noise * 0.14;

      cells.push({
        row,
        col,
        cx,
        cy,
        p0x: p0.x,
        p0y: p0.y,
        p1x: p1.x,
        p1y: p1.y,
        p2x: p2.x,
        p2y: p2.y,
        p3x: p3.x,
        p3y: p3.y,
        dist,
        openAt,
        tone,
        glitchSeed,
      });
    }
  }

  return {
    width: safeWidth,
    height: safeHeight,
    cellSize,
    cols,
    rows,
    cells,
  };
}

function fmt(n: number): string {
  return n.toFixed(1);
}

export function computeTriangleClipPath(
  grid: TriangleGrid,
  revealProgress: number,
  offsetY = 0
): string {
  const p = clamp01(revealProgress);
  if (p <= 0.002) {
    return "polygon(50% 50%, 50% 50%, 50% 50%)";
  }
  if (p >= 0.96) {
    return "none";
  }

  const waveP = smoothstep(0.0, 0.92, p) * 1.14;
  const stretch = computeRevealStretch(p);
  const centerX = grid.width * 0.5;
  const centerY = grid.height * 0.5;
  const parts: string[] = [];

  for (let row = 0; row < grid.rows; row++) {
    const rowStartIdx = row * grid.cols;

    let runStartCol: number | null = null;
    let runEndCol: number | null = null;

    const flushRun = () => {
      if (runStartCol === null || runEndCol === null) return;
      const topPoints: string[] = [];
      const botPoints: string[] = [];

      const firstCell = grid.cells[rowStartIdx + runStartCol];
      if (!firstCell) {
        runStartCol = null;
        runEndCol = null;
        return;
      }
      const fp0 = stretchPoint(firstCell.p0x, firstCell.p0y, centerX, centerY, stretch);
      topPoints.push(`${fmt(fp0.x)} ${fmt(fp0.y + offsetY)}`);

      for (let c = runStartCol; c <= runEndCol; c++) {
        const cell = grid.cells[rowStartIdx + c];
        if (!cell) continue;
        const cp1 = stretchPoint(cell.p1x, cell.p1y, centerX, centerY, stretch);
        topPoints.push(`${fmt(cp1.x)} ${fmt(cp1.y + offsetY)}`);
      }

      for (let c = runEndCol; c >= runStartCol; c--) {
        const cell = grid.cells[rowStartIdx + c];
        if (!cell) continue;
        const cp2 = stretchPoint(cell.p2x, cell.p2y, centerX, centerY, stretch);
        botPoints.push(`${fmt(cp2.x)} ${fmt(cp2.y + offsetY)}`);
      }
      const fp3 = stretchPoint(firstCell.p3x, firstCell.p3y, centerX, centerY, stretch);
      botPoints.push(`${fmt(fp3.x)} ${fmt(fp3.y + offsetY)}`);

      parts.push(`M ${topPoints.join(" L ")} L ${botPoints.join(" L ")} Z`);
      runStartCol = null;
      runEndCol = null;
    };

    for (let col = 0; col < grid.cols; col++) {
      const cell = grid.cells[rowStartIdx + col];
      if (!cell) continue;
      const localP = clamp01((waveP - cell.openAt) / 0.15);

      if (localP >= 0.98) {
        if (runStartCol === null) {
          runStartCol = col;
        }
        runEndCol = col;
      } else {
        flushRun();
        if (localP > 0.04) {
          const s = localP * 1.03;
          const v0 = stretchPoint(
            cell.cx + (cell.p0x - cell.cx) * s,
            cell.cy + (cell.p0y - cell.cy) * s,
            centerX,
            centerY,
            stretch
          );
          const v1 = stretchPoint(
            cell.cx + (cell.p1x - cell.cx) * s,
            cell.cy + (cell.p1y - cell.cy) * s,
            centerX,
            centerY,
            stretch
          );
          const v2 = stretchPoint(
            cell.cx + (cell.p2x - cell.cx) * s,
            cell.cy + (cell.p2y - cell.cy) * s,
            centerX,
            centerY,
            stretch
          );
          const v3 = stretchPoint(
            cell.cx + (cell.p3x - cell.cx) * s,
            cell.cy + (cell.p3y - cell.cy) * s,
            centerX,
            centerY,
            stretch
          );
          parts.push(
            `M ${fmt(v0.x)} ${fmt(v0.y + offsetY)} L ${fmt(v1.x)} ${fmt(v1.y + offsetY)} L ${fmt(v2.x)} ${fmt(v2.y + offsetY)} L ${fmt(v3.x)} ${fmt(v3.y + offsetY)} Z`
          );
        }
      }
    }

    flushRun();
  }

  if (parts.length === 0) {
    return "polygon(50% 50%, 50% 50%, 50% 50%)";
  }

  return `path("${parts.join(" ")}")`;
}

function drawScaledQuad(
  ctx: CanvasRenderingContext2D,
  cell: TriangleCell,
  scale: number,
  offsetX = 0,
  offsetY = 0
) {
  const x0 = cell.cx + (cell.p0x - cell.cx) * scale + offsetX;
  const y0 = cell.cy + (cell.p0y - cell.cy) * scale + offsetY;
  const x1 = cell.cx + (cell.p1x - cell.cx) * scale + offsetX;
  const y1 = cell.cy + (cell.p1y - cell.cy) * scale + offsetY;
  const x2 = cell.cx + (cell.p2x - cell.cx) * scale + offsetX;
  const y2 = cell.cy + (cell.p2y - cell.cy) * scale + offsetY;
  const x3 = cell.cx + (cell.p3x - cell.cx) * scale + offsetX;
  const y3 = cell.cy + (cell.p3y - cell.cy) * scale + offsetY;

  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
}

function paintTriangleRingOverlay(
  ctx: CanvasRenderingContext2D,
  grid: TriangleGrid,
  palette: TrianglePalette,
  revealProgress: number,
  preRevealShimmer: number,
  timeSec: number
): void {
  const p = clamp01(revealProgress);
  const shimmer = clamp01(preRevealShimmer);

  if (p >= 0.96) return;
  if (p <= 0.001 && shimmer <= 0.01) return;

  const waveP = smoothstep(0.0, 0.92, p) * 1.14;
  const stretch = computeRevealStretch(p);
  const endFade = 1 - smoothstep(0.84, 0.96, p);
  const chromaStrength = smoothstep(0.38, 0.72, p) * endFade;
  const stageCenterX = grid.width * 0.5;
  const stageCenterY = grid.height * 0.5;

  ctx.save();
  if (stretch > 0.001) {
    ctx.translate(stageCenterX, stageCenterY);
    ctx.scale(1 + stretch * 0.035, 1 + stretch * 0.075);
    ctx.translate(-stageCenterX, -stageCenterY);
  }
  ctx.lineWidth = 1;

  // 1. Pre-opening abstract warped square wireframe & active frontier mosaic
  for (let i = 0; i < grid.cells.length; i++) {
    const cell = grid.cells[i];
    const delta = waveP - cell.openAt;

    // Gentle live undulation matching the crumpled wireframe aesthetic
    const liveWaveX = Math.sin(timeSec * 1.7 + cell.row * 0.45 + cell.col * 0.3) * 1.8;
    const liveWaveY = Math.cos(timeSec * 1.5 + cell.col * 0.45 - cell.row * 0.3) * 1.8;

    // Pre-reveal abstract warped square wireframe near center before opening starts
    const wireMaxDist = 0.24 + shimmer * 0.34;
    if (p < 0.2 && shimmer > 0.02 && cell.dist < wireMaxDist) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 2.8 + cell.glitchSeed * 12);
      const wireAlpha = shimmer * (1 - cell.dist / wireMaxDist) * (0.18 + pulse * 0.26);
      if (wireAlpha > 0.02) {
        ctx.globalAlpha = wireAlpha;
        ctx.strokeStyle = palette.silver;
        drawScaledQuad(ctx, cell, 1, liveWaveX, liveWaveY);
        ctx.stroke();
      }
    }

    // Abstract warped square ring hugging the active clip-path frontier
    if (delta > -0.16 && delta < 0.14) {
      const ringFactor = 1 - Math.abs(delta + 0.01) / 0.15;
      if (ringFactor <= 0) continue;

      const jitter = 0.88 + 0.12 * Math.sin(timeSec * 3.8 + cell.glitchSeed * 14);

      if (delta < 0.015) {
        // Crisp warped square wireframe mesh just outside the opening edge
        ctx.globalAlpha = clamp01(ringFactor * 0.42 * jitter * endFade);
        ctx.strokeStyle = palette.silver;
        drawScaledQuad(ctx, cell, 1, liveWaveX, liveWaveY);
        ctx.stroke();
      } else {
        // Monochrome abstract square tiles (white, silver, charcoal) along opening frontier
        const scale = clamp01((delta / 0.12) * 0.94 + 0.14);
        const tileAlpha = clamp01(ringFactor * 0.88 * jitter * endFade);
        ctx.globalAlpha = tileAlpha;

        if (cell.tone > 0.66) {
          ctx.fillStyle = palette.white;
          drawScaledQuad(ctx, cell, scale, liveWaveX * 0.5, liveWaveY * 0.5);
          ctx.fill();
        } else if (cell.tone > 0.32) {
          ctx.fillStyle = palette.silver;
          drawScaledQuad(ctx, cell, scale * 0.92, liveWaveX * 0.5, liveWaveY * 0.5);
          ctx.fill();
        } else {
          ctx.fillStyle = palette.charcoal;
          drawScaledQuad(ctx, cell, scale, liveWaveX * 0.5, liveWaveY * 0.5);
          ctx.fill();
          ctx.globalAlpha = tileAlpha * 0.55;
          ctx.strokeStyle = palette.silver;
          ctx.stroke();
        }
      }
    }
  }

  // 2. Chromatic aberration RGB edge glitch quads (tight along outer opening edge)
  if (chromaStrength > 0.02) {
    ctx.globalCompositeOperation = "lighter";
    const centerX = grid.width / 2;

    for (let i = 0; i < grid.cells.length; i++) {
      const cell = grid.cells[i];
      if (cell.glitchSeed < 0.4) continue;

      const delta = waveP - cell.openAt;
      if (delta < -0.075 || delta > 0.085) continue;

      const edgeIntensity =
        (1 - Math.abs(delta) / 0.085) *
        chromaStrength *
        (0.45 + 0.55 * Math.abs(cell.cx - centerX) / Math.max(1, centerX));

      if (edgeIntensity <= 0.05) continue;

      const shift = 4 + cell.glitchSeed * 7;
      const scale = 0.76 + cell.tone * 0.28;

      ctx.globalAlpha = clamp01(edgeIntensity * 0.72);
      ctx.strokeStyle = palette.red;
      ctx.fillStyle = palette.red;
      drawScaledQuad(ctx, cell, scale, -shift, -shift * 0.2);
      if (cell.tone > 0.58) {
        ctx.fill();
      } else {
        ctx.stroke();
      }

      ctx.globalAlpha = clamp01(edgeIntensity * 0.6);
      ctx.strokeStyle = palette.green;
      ctx.fillStyle = palette.green;
      drawScaledQuad(ctx, cell, scale, 0, shift * 0.2);
      if (cell.tone > 0.72) {
        ctx.fill();
      } else {
        ctx.stroke();
      }

      ctx.globalAlpha = clamp01(edgeIntensity * 0.72);
      ctx.strokeStyle = palette.blue;
      ctx.fillStyle = palette.blue;
      drawScaledQuad(ctx, cell, scale, shift, shift * 0.2);
      if (cell.tone > 0.62) {
        ctx.fill();
      } else {
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

export function drawTriangleRingOverlay(
  ctx: CanvasRenderingContext2D,
  grid: TriangleGrid,
  palette: TrianglePalette,
  revealProgress: number,
  preRevealShimmer: number,
  timeSec: number
): void {
  ctx.clearRect(0, 0, grid.width, grid.height);
  paintTriangleRingOverlay(ctx, grid, palette, revealProgress, preRevealShimmer, timeSec);
}

export function extractClipPathData(clipPath: string): string | null {
  if (!clipPath.startsWith('path("') || !clipPath.endsWith('")')) {
    return null;
  }
  return clipPath.slice(6, -2);
}

export function drawTriangleCurtainMask(
  ctx: CanvasRenderingContext2D,
  grid: TriangleGrid,
  fillColor: string,
  revealProgress: number,
  mode: "cover" | "reveal"
): void {
  ctx.clearRect(0, 0, grid.width, grid.height);

  const p = clamp01(revealProgress);

  if (mode === "cover") {
    if (p <= 0.002) return;
    ctx.save();
    ctx.fillStyle = fillColor;
    if (p >= 0.96) {
      ctx.fillRect(0, 0, grid.width, grid.height);
      ctx.restore();
      return;
    }

    const clipPath = computeTriangleClipPath(grid, p);
    const pathData = extractClipPathData(clipPath);
    if (pathData && typeof Path2D !== "undefined") {
      ctx.fill(new Path2D(pathData));
    } else {
      fillOpenedCellsFallback(ctx, grid, p);
    }
    ctx.restore();
    return;
  }

  // mode === "reveal": start fully covered and punch open outward from center
  if (p >= 0.96) return;

  ctx.save();
  ctx.fillStyle = fillColor;
  ctx.fillRect(0, 0, grid.width, grid.height);

  if (p > 0.002) {
    const clipPath = computeTriangleClipPath(grid, p);
    const pathData = extractClipPathData(clipPath);
    ctx.globalCompositeOperation = "destination-out";
    if (pathData && typeof Path2D !== "undefined") {
      ctx.fill(new Path2D(pathData));
    } else {
      fillOpenedCellsFallback(ctx, grid, p);
    }
  }

  ctx.restore();
}

/**
 * Stage 1 (Grid intro): renders ONLY the gentle warped wireframe grid blooming over the
 * live original page content — zero black veil so original content stays 100% visible.
 */
export function drawTriangleTransitionGrid(
  ctx: CanvasRenderingContext2D,
  grid: TriangleGrid,
  palette: TrianglePalette,
  shimmerProgress: number,
  timeSec: number
): void {
  ctx.clearRect(0, 0, grid.width, grid.height);
  paintTriangleRingOverlay(ctx, grid, palette, 0, shimmerProgress, timeSec);
}

/**
 * Stage 2 (Cover wave): grows the warped mosaic veil cell-by-cell outward from the center
 * over the original page while hugging the frontier with wireframe + tiles + RGB glitch.
 */
export function drawTriangleTransitionCover(
  ctx: CanvasRenderingContext2D,
  grid: TriangleGrid,
  fillColor: string,
  palette: TrianglePalette,
  coverProgress: number,
  shimmerProgress: number,
  timeSec: number
): void {
  drawTriangleCurtainMask(ctx, grid, fillColor, coverProgress, "cover");
  paintTriangleRingOverlay(ctx, grid, palette, coverProgress, shimmerProgress, timeSec);
}

/**
 * Stage 3 (Reveal wave): single-canvas reveal renderer that opens the new page outward from
 * the center via destination-out mosaic quads + wireframe & RGB glitch frontier.
 */
export function drawTriangleTransitionReveal(
  ctx: CanvasRenderingContext2D,
  grid: TriangleGrid,
  fillColor: string,
  palette: TrianglePalette,
  revealProgress: number,
  timeSec: number,
  shimmerProgress = 0
): void {
  drawTriangleCurtainMask(ctx, grid, fillColor, revealProgress, "reveal");
  paintTriangleRingOverlay(ctx, grid, palette, revealProgress, shimmerProgress, timeSec);
}

function fillOpenedCellsFallback(
  ctx: CanvasRenderingContext2D,
  grid: TriangleGrid,
  revealProgress: number
): void {
  const waveP = smoothstep(0.0, 0.92, revealProgress) * 1.14;
  const stretch = computeRevealStretch(revealProgress);
  const centerX = grid.width * 0.5;
  const centerY = grid.height * 0.5;

  if (stretch > 0.001) {
    ctx.translate(centerX, centerY);
    ctx.scale(1 + stretch * 0.035, 1 + stretch * 0.075);
    ctx.translate(-centerX, -centerY);
  }

  for (let i = 0; i < grid.cells.length; i++) {
    const cell = grid.cells[i];
    const localP = clamp01((waveP - cell.openAt) / 0.15);
    if (localP <= 0.04) continue;
    const scale = localP >= 0.98 ? 1.02 : localP * 1.03;
    drawScaledQuad(ctx, cell, scale);
    ctx.fill();
  }
}

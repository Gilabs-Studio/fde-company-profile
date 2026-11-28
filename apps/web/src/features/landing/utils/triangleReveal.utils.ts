export interface TriangleCell {
  row: number;
  col: number;
  up: boolean;
  cx: number;
  cy: number;
  p0x: number;
  p0y: number;
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  dist: number;
  openAt: number;
  tone: number;
  glitchSeed: number;
}

export interface TriangleGrid {
  width: number;
  height: number;
  side: number;
  dx: number;
  triHeight: number;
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
  descriptions: [DescriptionFrameState, DescriptionFrameState];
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
    descriptions: [
      computeDescriptionSlice(p, 0.16, 0.53),
      computeDescriptionSlice(p, 0.53, 0.90),
    ],
    preRevealShimmer: smoothstep(0.87, 1.0, p),
  };
}

export function buildTriangleGrid(width: number, height: number): TriangleGrid {
  const safeWidth = Math.max(1, Math.round(width));
  const safeHeight = Math.max(1, Math.round(height));
  const side = safeWidth < 640 ? 28 : safeWidth < 1024 ? 34 : 38;
  const dx = side / 2;
  const triHeight = (side * Math.sqrt(3)) / 2;

  const cols = Math.ceil(safeWidth / dx) + 2;
  const rows = Math.ceil(safeHeight / triHeight) + 1;
  const centerX = safeWidth / 2;
  const centerY = safeHeight / 2;
  const maxRadius = Math.hypot(centerX, centerY) + side;

  const cells: TriangleCell[] = [];

  for (let row = 0; row < rows; row++) {
    const yTop = row * triHeight;
    const yBot = (row + 1) * triHeight;

    for (let col = -1; col < cols; col++) {
      const up = Math.abs(row + col) % 2 === 0;
      const xLeft = col * dx;
      const xMid = (col + 1) * dx;
      const xRight = (col + 2) * dx;

      const p0x = up ? xMid : xLeft;
      const p0y = yTop;
      const p1x = up ? xRight : xRight;
      const p1y = up ? yBot : yTop;
      const p2x = up ? xLeft : xMid;
      const p2y = yBot;

      const cx = (p0x + p1x + p2x) / 3;
      const cy = (p0y + p1y + p2y) / 3;

      const dist = Math.hypot(cx - centerX, cy - centerY) / maxRadius;
      const noise = hash2D(row, col);
      const tone = hash2D(row + 37, col - 19);
      const glitchSeed = hash2D(row - 73, col + 53);

      // Center opens first as a crisp circular mosaic ring
      const openAt = dist * 0.88 + noise * 0.12;

      cells.push({
        row,
        col,
        up,
        cx,
        cy,
        p0x,
        p0y,
        p1x,
        p1y,
        p2x,
        p2y,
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
    side,
    dx,
    triHeight,
    cols,
    rows,
    cells,
  };
}

function fmt(n: number): string {
  return n.toFixed(1);
}

export function computeTriangleClipPath(grid: TriangleGrid, revealProgress: number): string {
  const p = clamp01(revealProgress);
  if (p <= 0.002) {
    return "polygon(50% 50%, 50% 50%, 50% 50%)";
  }
  if (p >= 0.992) {
    return "none";
  }

  const waveP = smoothstep(0.0, 0.96, p) * 1.12;
  const parts: string[] = [];
  const totalCols = grid.cols + 1;

  for (let row = 0; row < grid.rows; row++) {
    const rowStartIdx = row * totalCols;
    const yTop = Math.max(0, row * grid.triHeight - 0.35);
    const yBot = (row + 1) * grid.triHeight + 0.35;

    let runStartCol: number | null = null;
    let runEndCol: number | null = null;

    const flushRun = () => {
      if (runStartCol === null || runEndCol === null) return;
      const startUp = Math.abs(row + runStartCol) % 2 === 0;
      const endUp = Math.abs(row + runEndCol) % 2 === 0;

      const topLeftX = startUp ? (runStartCol + 1) * grid.dx : runStartCol * grid.dx;
      const botLeftX = startUp ? runStartCol * grid.dx : (runStartCol + 1) * grid.dx;
      const topRightX = endUp ? (runEndCol + 1) * grid.dx : (runEndCol + 2) * grid.dx;
      const botRightX = endUp ? (runEndCol + 2) * grid.dx : (runEndCol + 1) * grid.dx;

      parts.push(
        `M ${fmt(topLeftX)} ${fmt(yTop)} L ${fmt(topRightX)} ${fmt(yTop)} L ${fmt(botRightX)} ${fmt(yBot)} L ${fmt(botLeftX)} ${fmt(yBot)} Z`
      );
      runStartCol = null;
      runEndCol = null;
    };

    for (let i = 0; i < totalCols; i++) {
      const cell = grid.cells[rowStartIdx + i];
      if (!cell) continue;
      const localP = clamp01((waveP - cell.openAt) / 0.14);

      if (localP >= 0.98) {
        if (runStartCol === null) {
          runStartCol = cell.col;
        }
        runEndCol = cell.col;
      } else {
        flushRun();
        if (localP > 0.04) {
          const s = localP * 1.03;
          const x0 = cell.cx + (cell.p0x - cell.cx) * s;
          const y0 = cell.cy + (cell.p0y - cell.cy) * s;
          const x1 = cell.cx + (cell.p1x - cell.cx) * s;
          const y1 = cell.cy + (cell.p1y - cell.cy) * s;
          const x2 = cell.cx + (cell.p2x - cell.cx) * s;
          const y2 = cell.cy + (cell.p2y - cell.cy) * s;
          parts.push(
            `M ${fmt(x0)} ${fmt(y0)} L ${fmt(x1)} ${fmt(y1)} L ${fmt(x2)} ${fmt(y2)} Z`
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

function drawScaledTri(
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

  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.closePath();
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

  const p = clamp01(revealProgress);
  const shimmer = clamp01(preRevealShimmer);

  if (p >= 0.995) return;
  if (p <= 0.001 && shimmer <= 0.01) return;

  const waveP = smoothstep(0.0, 0.96, p) * 1.12;
  const chromaStrength = smoothstep(0.38, 0.72, p) * (1 - smoothstep(0.94, 1.0, p));

  ctx.save();
  ctx.lineWidth = 1;

  // 1. Pre-opening subtle wireframe shimmer & tight monochrome mosaic ring
  for (let i = 0; i < grid.cells.length; i++) {
    const cell = grid.cells[i];
    const delta = waveP - cell.openAt;

    // Pre-reveal subtle wireframe glimmer near center before opening starts
    if (p < 0.18 && shimmer > 0.02 && cell.dist < 0.34) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.1 + cell.glitchSeed * 12);
      const wireAlpha = shimmer * (1 - cell.dist / 0.34) * (0.07 + pulse * 0.14);
      if (wireAlpha > 0.02) {
        ctx.globalAlpha = wireAlpha;
        ctx.strokeStyle = palette.silver;
        drawScaledTri(ctx, cell, 0.96);
        ctx.stroke();
      }
    }

    // Tight circular mosaic ring hugging the active clip-path frontier
    if (delta > -0.14 && delta < 0.12) {
      const ringFactor = 1 - Math.abs(delta + 0.01) / 0.13;
      if (ringFactor <= 0) continue;

      const jitter = 0.88 + 0.12 * Math.sin(timeSec * 4 + cell.glitchSeed * 14);

      if (delta < 0.015) {
        // Subtle crisp wireframe halo just outside the opening edge
        ctx.globalAlpha = clamp01(ringFactor * 0.28 * jitter);
        ctx.strokeStyle = palette.silver;
        drawScaledTri(ctx, cell, 0.94);
        ctx.stroke();
      } else {
        // Monochrome mosaic tiles (white, silver, charcoal) along opening frontier
        const scale = clamp01((delta / 0.11) * 0.95 + 0.15);
        const tileAlpha = clamp01(ringFactor * 0.9 * jitter);
        ctx.globalAlpha = tileAlpha;

        if (cell.tone > 0.66) {
          ctx.fillStyle = palette.white;
          drawScaledTri(ctx, cell, scale);
          ctx.fill();
        } else if (cell.tone > 0.32) {
          ctx.fillStyle = palette.silver;
          drawScaledTri(ctx, cell, scale * 0.92);
          ctx.fill();
        } else {
          ctx.fillStyle = palette.charcoal;
          drawScaledTri(ctx, cell, scale);
          ctx.fill();
          ctx.globalAlpha = tileAlpha * 0.55;
          ctx.strokeStyle = palette.silver;
          ctx.stroke();
        }
      }
    }
  }

  // 2. Chromatic aberration RGB edge glitch triangles (tight along outer opening edge)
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
      const scale = 0.74 + cell.tone * 0.3;

      ctx.globalAlpha = clamp01(edgeIntensity * 0.72);
      ctx.strokeStyle = palette.red;
      ctx.fillStyle = palette.red;
      drawScaledTri(ctx, cell, scale, -shift, -shift * 0.2);
      if (cell.tone > 0.58) {
        ctx.fill();
      } else {
        ctx.stroke();
      }

      ctx.globalAlpha = clamp01(edgeIntensity * 0.6);
      ctx.strokeStyle = palette.green;
      ctx.fillStyle = palette.green;
      drawScaledTri(ctx, cell, scale, 0, shift * 0.2);
      if (cell.tone > 0.72) {
        ctx.fill();
      } else {
        ctx.stroke();
      }

      ctx.globalAlpha = clamp01(edgeIntensity * 0.72);
      ctx.strokeStyle = palette.blue;
      ctx.fillStyle = palette.blue;
      drawScaledTri(ctx, cell, scale, shift, shift * 0.2);
      if (cell.tone > 0.62) {
        ctx.fill();
      } else {
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

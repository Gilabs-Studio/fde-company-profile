import * as React from "react";

export function FigProductionLayers() {
  return (
    <svg
      viewBox="0 0 180 140"
      fill="none"
      aria-hidden="true"
      className="w-40 h-32 mx-auto text-border-strong"
    >
      <g className="svg-layer-lift">
        <path
          d="M90 16 L148 44 L90 72 L32 44 Z"
          className="fill-surface-raised stroke-foreground/45 svg-draw-line"
          strokeWidth="1"
        />
        <ellipse
          cx="90"
          cy="44"
          rx="22"
          ry="11"
          className="stroke-foreground/30 svg-draw-line"
          strokeWidth="1"
        />
      </g>
      <path
        d="M32 64 L90 92 L148 64"
        className="stroke-border-strong svg-draw-line"
        strokeWidth="1"
      />
      <path
        d="M32 82 L90 110 L148 82"
        className="stroke-border-strong/75 svg-draw-line"
        strokeWidth="1"
      />
      <path
        d="M32 100 L90 128 L148 100"
        className="stroke-border-strong/45 svg-draw-line"
        strokeWidth="1"
      />
    </svg>
  );
}

export function FigAffordableBlocks() {
  return (
    <svg
      viewBox="0 0 180 140"
      fill="none"
      aria-hidden="true"
      className="w-40 h-32 mx-auto text-border-strong"
    >
      <g className="svg-layer-lift">
        <path
          d="M90 18 L122 34 L90 50 L58 34 Z"
          className="fill-surface-raised stroke-foreground/45 svg-draw-line"
          strokeWidth="1"
        />
        <path
          d="M58 34 L58 58 L90 74 L90 50"
          className="stroke-foreground/35 svg-draw-line"
          strokeWidth="1"
        />
        <path
          d="M122 34 L122 58 L90 74"
          className="stroke-foreground/35 svg-draw-line"
          strokeWidth="1"
        />
      </g>
      <path
        d="M46 58 L74 72 L46 86 L18 72 Z"
        className="fill-surface-raised stroke-border-strong svg-draw-line"
        strokeWidth="1"
      />
      <path
        d="M18 72 L18 94 L46 108 L74 94 L74 72"
        className="stroke-border-strong/70 svg-draw-line"
        strokeWidth="1"
      />
      <path
        d="M134 58 L162 72 L134 86 L106 72 Z"
        className="fill-surface-raised stroke-border-strong svg-draw-line"
        strokeWidth="1"
      />
      <path
        d="M106 72 L106 94 L134 108 L162 94 L162 72"
        className="stroke-border-strong/70 svg-draw-line"
        strokeWidth="1"
      />
      <path
        d="M90 82 L118 96 L90 110 L62 96 Z"
        className="fill-surface-raised stroke-foreground/40 svg-draw-line"
        strokeWidth="1"
      />
    </svg>
  );
}

export function FigSafeReviewBars() {
  return (
    <svg
      viewBox="0 0 180 140"
      fill="none"
      aria-hidden="true"
      className="w-40 h-32 mx-auto text-border-strong"
    >
      <g className="svg-layer-lift">
        <path
          d="M96 20 L146 44 L146 92 L96 68 Z"
          className="fill-surface-raised stroke-foreground/45 svg-draw-line"
          strokeWidth="1"
        />
        <path
          d="M114 48 L122 56 L134 42"
          className="stroke-foreground/75 svg-draw-line"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <path
        d="M72 44 L122 68 L122 106 L72 82 Z"
        className="fill-background stroke-border-strong svg-draw-line"
        strokeWidth="1"
      />
      <path
        d="M50 66 L100 90 L100 116 L50 92 Z"
        className="fill-background stroke-border-strong/70 svg-draw-line"
        strokeWidth="1"
      />
      <path
        d="M32 86 L82 110 L82 124 L32 100 Z"
        className="fill-background stroke-border-strong/45 svg-draw-line"
        strokeWidth="1"
      />
    </svg>
  );
}

export function FigStepSignup() {
  return (
    <svg
      viewBox="0 0 140 100"
      fill="none"
      aria-hidden="true"
      className="w-32 h-24 text-border-strong"
    >
      <rect
        x="18"
        y="18"
        width="104"
        height="64"
        rx="8"
        className="fill-surface-raised stroke-foreground/40 svg-draw-line"
        strokeWidth="1"
      />
      <line x1="32" y1="36" x2="72" y2="36" className="stroke-foreground/60 svg-draw-line" strokeWidth="1" />
      <line x1="32" y1="48" x2="96" y2="48" className="stroke-border-strong svg-draw-line" strokeWidth="1" />
      <rect
        x="32"
        y="60"
        width="36"
        height="10"
        rx="5"
        className="stroke-foreground/50 svg-draw-line"
        strokeWidth="1"
      />
    </svg>
  );
}

export function FigStepBacklog() {
  return (
    <svg
      viewBox="0 0 140 100"
      fill="none"
      aria-hidden="true"
      className="w-32 h-24 text-border-strong"
    >
      <path
        d="M28 24 L112 24 L112 42 L28 42 Z"
        className="fill-surface-raised stroke-foreground/45 svg-draw-line svg-layer-lift"
        strokeWidth="1"
      />
      <path
        d="M28 48 L112 48 L112 64 L28 64 Z"
        className="fill-background stroke-border-strong svg-draw-line"
        strokeWidth="1"
      />
      <path
        d="M28 70 L112 70 L112 84 L28 84 Z"
        className="fill-background stroke-border-strong/55 svg-draw-line"
        strokeWidth="1"
      />
      <circle cx="40" cy="33" r="2.5" className="fill-foreground/70" />
      <line x1="50" y1="33" x2="98" y2="33" className="stroke-foreground/50 svg-draw-line" strokeWidth="1" />
    </svg>
  );
}

export function FigStepBuild() {
  return (
    <svg
      viewBox="0 0 140 100"
      fill="none"
      aria-hidden="true"
      className="w-32 h-24 text-border-strong"
    >
      <circle
        cx="38"
        cy="50"
        r="12"
        className="fill-surface-raised stroke-foreground/45 svg-draw-line"
        strokeWidth="1"
      />
      <circle
        cx="102"
        cy="34"
        r="10"
        className="fill-surface-raised stroke-border-strong svg-draw-line svg-layer-lift"
        strokeWidth="1"
      />
      <circle
        cx="102"
        cy="68"
        r="10"
        className="fill-surface-raised stroke-foreground/45 svg-draw-line"
        strokeWidth="1"
      />
      <path
        d="M50 47 L92 36 M50 53 L92 66"
        className="stroke-foreground/40 svg-draw-line"
        strokeWidth="1"
      />
    </svg>
  );
}

export function FigStepDeploy() {
  return (
    <svg
      viewBox="0 0 140 100"
      fill="none"
      aria-hidden="true"
      className="w-32 h-24 text-border-strong"
    >
      <rect x="26" y="58" width="16" height="24" rx="2" className="stroke-border-strong/55 svg-draw-line" strokeWidth="1" />
      <rect x="50" y="44" width="16" height="38" rx="2" className="stroke-border-strong/80 svg-draw-line" strokeWidth="1" />
      <rect x="74" y="30" width="16" height="52" rx="2" className="fill-surface-raised stroke-foreground/45 svg-draw-line" strokeWidth="1" />
      <rect x="98" y="18" width="16" height="64" rx="2" className="fill-surface-raised stroke-foreground/70 svg-draw-line svg-layer-lift" strokeWidth="1" />
    </svg>
  );
}

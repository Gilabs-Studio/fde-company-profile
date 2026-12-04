"use client";

import * as React from "react";

export type LandingTransitionPhase = "idle" | "grid" | "waiting" | "revealing";

export interface LandingTransitionOverlayProps {
  phase: LandingTransitionPhase;
  hasSnapshot: boolean;
  snapshotHostRef: React.RefObject<HTMLDivElement | null>;
  snapshotScrollerRef: React.RefObject<HTMLDivElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

/**
 * Purely presentational transition layers:
 * 1) Fixed snapshot backdrop holding a freeze-frame of the outgoing page (z-40)
 * 2) Single full-viewport canvas drawing the warped wireframe grid & mosaic ring (z-60)
 * Always pointer-events: none and aria-hidden="true".
 */
export function LandingTransitionOverlay({
  phase,
  hasSnapshot,
  snapshotHostRef,
  snapshotScrollerRef,
  canvasRef,
}: LandingTransitionOverlayProps) {
  const showSnapshot = hasSnapshot && (phase === "waiting" || phase === "revealing");

  return (
    <>
      <div
        ref={snapshotHostRef}
        className="landing-page-snapshot"
        data-active={showSnapshot ? "true" : "false"}
        aria-hidden="true"
        inert={true}
      >
        <div ref={snapshotScrollerRef} className="landing-page-snapshot-scroller" />
      </div>

      <div
        className="landing-page-transition"
        data-phase={phase}
        aria-hidden="true"
      >
        <canvas
          ref={canvasRef}
          className="landing-page-transition-canvas"
        />
      </div>
    </>
  );
}

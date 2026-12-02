"use client";

import * as React from "react";
import type { LandingIndustriesState } from "../types/landing.types";

/**
 * Manages active and previous industry indices for smooth crossfade transitions
 * in the landing page Industries showcase section.
 */
export function useLandingIndustries(initialIndex = 0): LandingIndustriesState {
  const [activeIndex, setActiveIndex] = React.useState(initialIndex);
  const [previousIndex, setPreviousIndex] = React.useState<number | null>(null);

  const selectIndustry = React.useCallback((nextIndex: number) => {
    setActiveIndex((current) => {
      if (current === nextIndex) return current;
      setPreviousIndex(current);
      return nextIndex;
    });
  }, []);

  return {
    activeIndex,
    previousIndex,
    selectIndustry,
  };
}

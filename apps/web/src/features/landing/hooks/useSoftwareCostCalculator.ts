"use client";

import * as React from "react";
import type { LandingHeaderSurface } from "../types/landing.types";
import {
  DEFAULT_SOFTWARE_CALCULATOR_INPUT,
  buildCalculatorWhatsappUrl,
  calculateSoftwareCostComparison,
  clampModuleCount,
  type SoftwareCalculatorInput,
  type SoftwareCalculatorOptionKey,
  type SoftwareCostCalculatorState,
  type SoftwareDurationMonths,
  type SoftwareProjectKind,
} from "../utils/softwareCalculator.data";

export function useSoftwareCostCalculator(): SoftwareCostCalculatorState {
  const [headerSurface, setHeaderSurface] =
    React.useState<LandingHeaderSurface>("dark");
  const [input, setInput] = React.useState<SoftwareCalculatorInput>(
    DEFAULT_SOFTWARE_CALCULATOR_INPUT
  );

  React.useEffect(() => {
    if (typeof document === "undefined") return;
    const syncTheme = () => {
      const theme = document.documentElement.dataset.theme;
      setHeaderSurface(theme === "light" ? "light" : "dark");
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  const comparison = React.useMemo(
    () => calculateSoftwareCostComparison(input),
    [input]
  );

  const whatsappUrl = React.useMemo(
    () => buildCalculatorWhatsappUrl(input, comparison),
    [input, comparison]
  );

  const setProjectKind = React.useCallback((projectKind: SoftwareProjectKind) => {
    setInput((prev) => ({ ...prev, projectKind }));
  }, []);

  const setModuleCount = React.useCallback((rawCount: number) => {
    const moduleCount = clampModuleCount(rawCount);
    setInput((prev) => ({ ...prev, moduleCount }));
  }, []);

  const setDurationMonths = React.useCallback(
    (durationMonths: SoftwareDurationMonths) => {
      setInput((prev) => ({ ...prev, durationMonths }));
    },
    []
  );

  const toggleOption = React.useCallback(
    (option: SoftwareCalculatorOptionKey) => {
      setInput((prev) => ({ ...prev, [option]: !prev[option] }));
    },
    []
  );

  const resetDefaults = React.useCallback(() => {
    setInput(DEFAULT_SOFTWARE_CALCULATOR_INPUT);
  }, []);

  return {
    headerSurface,
    input,
    comparison,
    whatsappUrl,
    setProjectKind,
    setModuleCount,
    setDurationMonths,
    toggleOption,
    resetDefaults,
  };
}

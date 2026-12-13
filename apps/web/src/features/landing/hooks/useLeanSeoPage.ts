"use client";

import * as React from "react";
import type { LandingHeaderSurface } from "../types/landing.types";

export interface LeanSeoPageState {
  headerSurface: LandingHeaderSurface;
}

export function useLeanSeoPage(): LeanSeoPageState {
  const [headerSurface, setHeaderSurface] = React.useState<LandingHeaderSurface>("dark");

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

  return { headerSurface };
}

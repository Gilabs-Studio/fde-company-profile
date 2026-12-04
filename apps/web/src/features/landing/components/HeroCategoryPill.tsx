"use client";

import * as React from "react";
import { Globe, Layers, LayoutDashboard, Store, Users } from "lucide-react";

interface AppCategoryItem {
  label: string;
  Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

const APP_CATEGORIES: AppCategoryItem[] = [
  { label: "Sistem ERP", Icon: Layers },
  { label: "Aplikasi CRM", Icon: Users },
  { label: "Sistem Kasir POS", Icon: Store },
  { label: "Website Perusahaan", Icon: Globe },
  { label: "Dashboard Internal", Icon: LayoutDashboard },
];

export interface HeroCategoryPillProps {
  active: boolean;
  reducedMotion: boolean;
}

export function HeroCategoryPill({ active, reducedMotion }: HeroCategoryPillProps) {
  const [index, setIndex] = React.useState(0);
  const [prevIndex, setPrevIndex] = React.useState<number | null>(null);
  const [hasTransitioned, setHasTransitioned] = React.useState(false);
  const [hoveredOrFocused, setHoveredOrFocused] = React.useState(false);
  const [pausedByClick, setPausedByClick] = React.useState(false);
  const [tabHidden, setTabHidden] = React.useState(false);

  React.useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisibility = () => setTabHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const shouldCycle =
    active && !reducedMotion && !hoveredOrFocused && !pausedByClick && !tabHidden;

  React.useEffect(() => {
    if (!shouldCycle) return;
    const timer = window.setInterval(() => {
      setHasTransitioned(true);
      setIndex((prev) => {
        setPrevIndex(prev);
        return (prev + 1) % APP_CATEGORIES.length;
      });
    }, 2600);
    return () => window.clearInterval(timer);
  }, [shouldCycle]);

  React.useEffect(() => {
    if (prevIndex === null) return;
    const clearTimer = window.setTimeout(() => setPrevIndex(null), 500);
    return () => window.clearTimeout(clearTimer);
  }, [prevIndex]);

  const current = APP_CATEGORIES[index] ?? APP_CATEGORIES[0];
  const previous = prevIndex !== null ? APP_CATEGORIES[prevIndex] : null;
  const CurrentIcon = current.Icon;
  const PreviousIcon = previous?.Icon ?? null;

  return (
    <button
      type="button"
      onClick={() => setPausedByClick((prev) => !prev)}
      onMouseEnter={() => setHoveredOrFocused(true)}
      onMouseLeave={() => setHoveredOrFocused(false)}
      onFocus={() => setHoveredOrFocused(true)}
      onBlur={() => setHoveredOrFocused(false)}
      aria-pressed={pausedByClick}
      aria-label={`Jeda atau lanjutkan rotasi kategori aplikasi GiLabs (saat ini: ${current.label})`}
      className="hero-pill-stage cursor-pointer"
    >
      {previous && PreviousIcon && !reducedMotion && (
        <span
          key={`badge-exit-${previous.label}`}
          className="hero-pill-badge hero-pill-badge-exit"
          aria-hidden="true"
        >
          <PreviousIcon className="h-3.5 w-3.5 shrink-0 text-foreground/85" aria-hidden={true} />
          <span>{previous.label}</span>
        </span>
      )}

      <span
        key={`badge-enter-${current.label}`}
        data-animate={hasTransitioned && !reducedMotion ? "true" : "false"}
        className="hero-pill-badge hero-pill-badge-enter"
      >
        <CurrentIcon className="h-3.5 w-3.5 shrink-0 text-foreground/85" aria-hidden={true} />
        <span>{current.label}</span>
      </span>
    </button>
  );
}

"use client";

import * as React from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export interface TypingPlaceholderOverlayProps {
  examples: readonly string[];
  isHidden: boolean;
  isPaused?: boolean;
  minPrefixLength?: number;
  typingSpeedMs?: number;
  deletingSpeedMs?: number;
  holdDurationMs?: number;
  variant?: "textarea" | "input";
  className?: string;
}

function findSharedPrefixLength(items: readonly string[]): number {
  if (items.length < 2) return 0;
  const first = items[0];
  let len = 0;
  while (len < first.length && items.every((item) => item[len] === first[len])) {
    len += 1;
  }
  return len;
}

export function useReducedMotionPreference(): boolean {
  const [reducedMotion, setReducedMotion] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reducedMotion;
}

export function TypingPlaceholderOverlay({
  examples,
  isHidden,
  isPaused = false,
  minPrefixLength,
  typingSpeedMs = 26,
  deletingSpeedMs = 14,
  holdDurationMs = 2400,
  variant = "textarea",
  className,
}: TypingPlaceholderOverlayProps) {
  const reducedMotion = useReducedMotionPreference();
  const basePrefix = React.useMemo(
    () => minPrefixLength ?? findSharedPrefixLength(examples),
    [examples, minPrefixLength]
  );

  const [exampleIdx, setExampleIdx] = React.useState(0);
  const [phase, setPhase] = React.useState<"typing" | "holding" | "deleting">("typing");
  const [charCount, setCharCount] = React.useState(() =>
    Math.min(examples[0]?.length ?? 0, Math.max(basePrefix, 8))
  );

  const activeExample = examples[exampleIdx % Math.max(examples.length, 1)] ?? "";

  React.useEffect(() => {
    if (isHidden || reducedMotion || isPaused || examples.length === 0) {
      return;
    }

    let timer: number | undefined;

    if (phase === "typing") {
      if (charCount < activeExample.length) {
        timer = window.setTimeout(() => {
          setCharCount((prev) => prev + 1);
        }, typingSpeedMs);
      } else {
        timer = window.setTimeout(() => {
          setPhase("deleting");
        }, holdDurationMs);
      }
    } else if (phase === "deleting") {
      const floor = Math.min(basePrefix, activeExample.length);
      if (charCount > floor) {
        timer = window.setTimeout(() => {
          setCharCount((prev) => Math.max(floor, prev - 1));
        }, deletingSpeedMs);
      } else {
        setExampleIdx((prev) => (prev + 1) % examples.length);
        setPhase("typing");
      }
    }

    return () => {
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [
    activeExample,
    basePrefix,
    charCount,
    deletingSpeedMs,
    examples.length,
    holdDurationMs,
    isHidden,
    isPaused,
    phase,
    reducedMotion,
    typingSpeedMs,
  ]);

  if (isHidden || examples.length === 0) {
    return null;
  }

  const displayedText = reducedMotion ? examples[0] : activeExample.slice(0, charCount);
  const showCaret = !reducedMotion && !isPaused;

  return (
    <div
      aria-hidden="true"
      data-testid={variant === "textarea" ? "typing-placeholder-textarea" : "typing-placeholder-input"}
      className={cn(
        "pointer-events-none select-none absolute inset-0 overflow-hidden text-muted-foreground",
        variant === "textarea"
          ? "px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap"
          : "px-3.5 py-2 text-xs flex items-center truncate",
        className
      )}
    >
      <span>{displayedText}</span>
      {showCaret && <span className="typing-caret ml-0.5" />}
    </div>
  );
}

export interface TypingMotionToggleProps {
  isPaused: boolean;
  onToggle: () => void;
  className?: string;
}
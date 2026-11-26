import * as React from "react";
import { cn } from "@/shared/lib/cn";

export interface SegmentedProgressProps {
  segments: number;
  ariaLabel: string;
  valueText?: string;
  className?: string;
}

export function SegmentedProgress({
  segments,
  ariaLabel,
  valueText,
  className,
}: SegmentedProgressProps) {
  const clamped = Math.min(5, Math.max(0, Math.round(segments)));
  const fillClass = clamped === 1 ? "bg-danger" : clamped === 2 ? "bg-warning" : "bg-primary";

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={5}
      aria-valuenow={clamped}
      aria-valuetext={valueText ?? `${clamped} dari 5`}
      className={cn("grid grid-cols-5 gap-1 w-20 sm:w-24 shrink-0", className)}
    >
      {[1, 2, 3, 4, 5].map((step) => (
        <span
          key={step}
          aria-hidden="true"
          className={cn("h-1.5 rounded-full transition-colors", step <= clamped ? fillClass : "bg-secondary")}
        />
      ))}
    </div>
  );
}

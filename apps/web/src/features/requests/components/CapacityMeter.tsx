import * as React from "react";
import { cn } from "@/shared/lib/cn";

export interface CapacityMeterProps {
  used: number;
  total: number;
  className?: string;
}

export function CapacityMeter({ used, total, className }: CapacityMeterProps) {
  const percentage = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
  const isFull = used >= total;

  const widthClass =
    percentage >= 100
      ? "w-full"
      : percentage >= 75
      ? "w-3/4"
      : percentage >= 50
      ? "w-1/2"
      : percentage >= 25
      ? "w-1/4"
      : percentage > 0
      ? "w-1/6"
      : "w-0";

  return (
    <div className={cn("p-4 rounded-xl bg-secondary/40 space-y-2 select-none", className)}>
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-foreground">Kapasitas Slot Aktif</span>
        <span className={cn("font-medium", isFull ? "text-warning" : "text-primary")}>
          {used} / {total} Slot
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-300", isFull ? "bg-warning" : "bg-primary", widthClass)}
        />
      </div>
    </div>
  );
}

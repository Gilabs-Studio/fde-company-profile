import * as React from "react";
import { cn } from "@/shared/lib/cn";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl bg-card text-card-foreground p-4 transition-all duration-200",
        className
      )}
      {...props}
    />
  );
}

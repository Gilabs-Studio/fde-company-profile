"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { useTheme } from "@/shared/hooks/useTheme";

export interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const nextLabel = theme === "light" ? "Mode Gelap" : "Mode Terang";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={nextLabel}
      aria-label="Ganti tema tampilan"
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0",
        className
      )}
    >
      <span className="theme-show-in-dark items-center justify-center">
        <Sun className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="theme-show-in-light items-center justify-center">
        <Moon className="h-4 w-4" aria-hidden="true" />
      </span>
    </button>
  );
}

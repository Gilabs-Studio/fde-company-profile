import * as React from "react";
import { Search } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  variant?: "default" | "search";
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    { className, type = "text", variant = "default", onFocus, onKeyDown, ...props },
    ref
  ) => {
    // 1. Auto-select saat onFocus (kecuali tipe file, color, date, time, checkbox, radio)
    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      const excludedTypes = ["date", "time", "color", "file", "checkbox", "radio"];
      if (!excludedTypes.includes(type)) {
        e.currentTarget.select();
      }
      onFocus?.(e);
    };

    // 2. Filter input angka jika type="number"
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (type === "number") {
        const allowedKeys = [
          "Backspace",
          "Delete",
          "Tab",
          "Escape",
          "Enter",
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "-",
          ".",
        ];
        if (!allowedKeys.includes(e.key) && !/^[0-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
        }
      }
      onKeyDown?.(e);
    };

    if (variant === "search") {
      return (
        <div
          className={cn(
            "flex items-center gap-2.5 h-9 w-full bg-secondary rounded-full px-3.5 text-muted-foreground transition-all duration-150 border border-transparent focus-within:border-primary/50 focus-within:text-foreground",
            className
          )}
        >
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            ref={ref}
            type={type}
            onFocus={handleFocus}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
            {...props}
          />
        </div>
      );
    }

    return (
      <input
        ref={ref}
        type={type}
        onFocus={handleFocus}
        onKeyDown={handleKeyDown}
        className={cn(
          "flex h-9 w-full rounded-xl bg-secondary px-3 py-1 text-xs text-foreground placeholder:text-muted-foreground border border-transparent transition-all duration-200 focus-visible:outline-none focus-visible:border-primary/60 disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";

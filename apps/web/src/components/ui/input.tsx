import * as React from "react";
import { Eye, EyeOff, Search } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  variant?: "default" | "search";
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    { className, type = "text", variant = "default", onFocus, onKeyDown, ...props },
    ref
  ) => {
    const [showPassword, setShowPassword] = React.useState(false);

    // 1. Auto-select on focus (except file, color, date, time, checkbox, radio, password)
    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      const excludedTypes = ["date", "time", "color", "file", "checkbox", "radio", "password"];
      if (!excludedTypes.includes(type)) {
        e.currentTarget.select();
      }
      onFocus?.(e);
    };

    // 2. Filter non-numeric characters for type="number"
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
            "flex items-center gap-2.5 h-10 w-full bg-secondary rounded-full px-3.5 text-muted-foreground transition-all duration-150 border border-transparent focus-within:border-primary/50 focus-within:text-foreground",
            className
          )}
        >
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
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

    if (type === "password") {
      return (
        <div className="relative w-full">
          <input
            ref={ref}
            type={showPassword ? "text" : "password"}
            onFocus={handleFocus}
            onKeyDown={handleKeyDown}
            className={cn(
              "flex h-10 w-full rounded-xl bg-secondary pl-3.5 pr-11 py-2 text-xs text-foreground placeholder:text-muted-foreground border border-border/50 transition-all duration-200 focus-visible:outline-none focus-visible:border-primary/60 aria-[invalid=true]:border-destructive disabled:cursor-not-allowed disabled:opacity-50",
              className
            )}
            {...props}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            aria-pressed={showPassword}
            className="absolute right-0 top-0 bottom-0 flex w-11 items-center justify-center rounded-r-xl text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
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
          "flex h-10 w-full rounded-xl bg-secondary px-3.5 py-2 text-xs text-foreground placeholder:text-muted-foreground border border-border/50 transition-all duration-200 focus-visible:outline-none focus-visible:border-primary/60 aria-[invalid=true]:border-destructive disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";

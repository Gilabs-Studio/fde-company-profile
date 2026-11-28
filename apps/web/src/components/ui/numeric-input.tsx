import * as React from "react";
import { cn } from "@/shared/lib/cn";

const idNumberFormatter = new Intl.NumberFormat("id-ID");

export interface NumericInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "defaultValue" | "onChange"
  > {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
}

/**
 * Boilerplate numeric input with Indonesian dot thousand separators (e.g., 1.500.000).
 * Auto-selects on focus and emits parsed non-negative integers via onValueChange.
 */
export const NumericInput = React.forwardRef<HTMLInputElement, NumericInputProps>(
  ({ className, value, onValueChange, min = 0, max, onFocus, ...props }, ref) => {
    const formattedValue =
      Number.isFinite(value) && value >= 0
        ? idNumberFormatter.format(Math.trunc(value))
        : "0";

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const digitsOnly = e.target.value.replace(/[^0-9]/g, "");
      let parsed = digitsOnly === "" ? 0 : parseInt(digitsOnly, 10);
      if (Number.isNaN(parsed)) parsed = 0;
      if (typeof min === "number" && parsed < min) parsed = min;
      if (typeof max === "number" && parsed > max) parsed = max;
      onValueChange(parsed);
    };

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      e.currentTarget.select();
      onFocus?.(e);
    };

    return (
      <input
        ref={ref}
        type="text"
        inputMode="numeric"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        value={formattedValue}
        onChange={handleChange}
        onFocus={handleFocus}
        className={cn(
          "flex h-10 w-full rounded-xl bg-secondary px-3.5 py-2 text-xs text-foreground placeholder:text-muted-foreground border border-border/50 transition-all duration-200 focus-visible:outline-none focus-visible:border-primary/60 aria-[invalid=true]:border-destructive disabled:cursor-not-allowed disabled:opacity-50 tabular-nums",
          className
        )}
        {...props}
      />
    );
  }
);

NumericInput.displayName = "NumericInput";

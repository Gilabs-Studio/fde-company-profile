import * as React from "react";
import { cn } from "@/shared/lib/cn";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "default",
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const baseClasses =
      "inline-flex items-center justify-center font-semibold transition-all duration-300 cursor-pointer select-none disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed hover:-translate-y-0.5 active:translate-y-0 hover:shadow-lg hover:shadow-primary/30 rounded-xl";

    const variantClasses = {
      default:
        "bg-primary text-primary-foreground font-semibold hover:opacity-95 active:scale-[0.98] border border-transparent",
      secondary:
        "bg-secondary text-secondary-foreground font-semibold hover:bg-accent active:scale-[0.98] border border-transparent",
      outline:
        "border border-border text-foreground font-semibold hover:bg-secondary active:scale-[0.98]",
      ghost:
        "text-muted-foreground hover:text-foreground hover:bg-secondary border border-transparent",
      destructive:
        "bg-destructive text-destructive-foreground font-semibold hover:opacity-90 border border-transparent",
      link: "text-link underline-offset-4 hover:underline border-transparent shadow-none hover:translate-y-0 active:translate-y-0 hover:shadow-none",
    };

    const sizeClasses = {
      sm: "h-8 px-3 text-xs gap-1.5",
      default: "h-9 px-4 text-xs font-semibold gap-2",
      lg: "h-11 px-5 text-sm font-semibold gap-2",
      icon: "h-9 w-9 p-0",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseClasses, variantClasses[variant], sizeClasses[size], className)}
        {...props}
      >
        {isLoading ? (
          <span className="inline-flex items-center gap-2">
            <svg
              className="h-4 w-4 animate-spin text-current"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            <span>{children}</span>
          </span>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = "Button";

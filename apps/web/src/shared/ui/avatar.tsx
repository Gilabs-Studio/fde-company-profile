import * as React from "react";
import { cn } from "@/shared/lib/cn";

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  name?: string;
  src?: string;
  size?: "sm" | "default" | "lg";
}

export function Avatar({ name = "U", src, size = "default", className, ...props }: AvatarProps) {
  const sizeClasses = {
    sm: "h-7 w-7 text-xs",
    default: "h-9 w-9 text-xs",
    lg: "h-11 w-11 text-sm font-bold",
  };

  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center rounded-circle bg-secondary font-semibold text-foreground overflow-hidden shrink-0 select-none",
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {src ? (
        <img src={src} alt={name} className="h-full w-full object-cover rounded-circle" />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
}

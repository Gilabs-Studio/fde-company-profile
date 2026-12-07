import * as React from "react";
import { cn } from "@/shared/lib/cn";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "success" | "warning" | "destructive" | "outline";
}

export function Badge({ className, variant = "default", children, ...props }: BadgeProps) {
  const variantClasses = {
    default: "bg-primary/20 text-primary border-transparent",
    secondary: "bg-secondary text-secondary-foreground border-transparent",
    success: "bg-success/15 text-success border-transparent",
    warning: "bg-warning/15 text-warning border-transparent",
    destructive: "bg-destructive/15 text-destructive border-transparent",
    outline: "border border-border text-foreground",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors select-none",
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface StatusBadgeProps {
  status: "active" | "in_progress" | "pending" | "review" | "completed" | "cancelled" | "expired" | "past_due" | string;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const statusMap: Record<string, { dotClass: string; textClass: string; defaultLabel: string }> = {
    inbox: { dotClass: "bg-warning", textClass: "text-warning", defaultLabel: "Menunggu Konfirmasi" },
    planned: { dotClass: "bg-info", textClass: "text-info", defaultLabel: "Terjadwal" },
    active: { dotClass: "bg-info", textClass: "text-info", defaultLabel: "Dikerjakan" },
    in_review: { dotClass: "bg-warning", textClass: "text-warning", defaultLabel: "Menunggu Review" },
    done: { dotClass: "bg-success", textClass: "text-success", defaultLabel: "Selesai" },
    parked: { dotClass: "bg-muted-foreground", textClass: "text-muted-foreground", defaultLabel: "Ditunda" },
    completed: { dotClass: "bg-success", textClass: "text-success", defaultLabel: "Selesai" },
    in_progress: { dotClass: "bg-primary", textClass: "text-primary", defaultLabel: "Dikerjakan" },
    review: { dotClass: "bg-warning", textClass: "text-warning", defaultLabel: "Review" },
    pending: { dotClass: "bg-warning", textClass: "text-warning", defaultLabel: "Menunggu" },
    cancelled: { dotClass: "bg-muted-foreground", textClass: "text-muted-foreground", defaultLabel: "Dibatalkan" },
    expired: { dotClass: "bg-destructive", textClass: "text-destructive", defaultLabel: "Kedaluwarsa" },
    past_due: { dotClass: "bg-destructive", textClass: "text-destructive", defaultLabel: "Menunggak" },
  };

  const item = statusMap[status] || { dotClass: "bg-muted-foreground", textClass: "text-muted-foreground", defaultLabel: status };

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", item.textClass, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", item.dotClass)} />
      <span>{label || item.defaultLabel}</span>
    </span>
  );
}

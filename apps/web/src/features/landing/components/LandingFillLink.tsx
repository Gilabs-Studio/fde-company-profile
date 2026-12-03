"use client";

import * as React from "react";
import { Link } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";

export interface LandingFillLinkProps {
  href: string;
  variant?: "primary" | "outline";
  className?: string;
  children: React.ReactNode;
}

function updateFillOrigin(e: React.PointerEvent<HTMLAnchorElement>) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const maxX = Math.max(x, rect.width - x);
  const maxY = Math.max(y, rect.height - y);
  const radius = Math.hypot(maxX, maxY) + 2;

  el.style.setProperty("--fill-x", `${x}px`);
  el.style.setProperty("--fill-y", `${y}px`);
  el.style.setProperty("--fill-r", `${radius}px`);
}

export function LandingFillLink({
  href,
  variant = "primary",
  className,
  children,
}: LandingFillLinkProps) {
  return (
    <Link
      href={href}
      onPointerEnter={updateFillOrigin}
      onPointerLeave={updateFillOrigin}
      className={cn(
        variant === "primary" ? "landing-btn-curtain" : "landing-btn-outline",
        className
      )}
    >
      <span className="landing-fill-base">{children}</span>
      <span className="landing-fill-ink" aria-hidden="true">
        {children}
      </span>
    </Link>
  );
}

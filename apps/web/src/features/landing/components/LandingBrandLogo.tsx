"use client";

import { ProgressiveImage } from "@/shared/ui/progressive-image";
import { cn } from "@/shared/lib/cn";

export interface LandingBrandLogoProps {
  className?: string;
}

export function LandingBrandLogo({ className }: LandingBrandLogoProps) {
  return (
    <ProgressiveImage
      src="/logo-gilabs.png"
      alt="GiLabs"
      width={563}
      height={138}
      decoding="async"
      wrapperClassName="inline-flex items-center"
      className={cn("brand-logo h-6 w-auto max-w-full object-contain", className)}
    />
  );
}

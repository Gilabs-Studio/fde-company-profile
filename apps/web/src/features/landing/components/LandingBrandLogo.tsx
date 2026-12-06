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
      srcSet="/logo-gilabs-200w.png 200w, /logo-gilabs.png 563w"
      sizes="98px"
      alt="GiLabs"
      width={563}
      height={138}
      decoding="async"
      wrapperClassName="inline-flex items-center"
      className={cn("brand-logo h-6 w-auto max-w-full object-contain", className)}
    />
  );
}

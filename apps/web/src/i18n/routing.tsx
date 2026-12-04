"use client";

import NextLink from "next/link";
import {
  useRouter as useNextRouter,
  usePathname as useNextPathname,
  redirect as nextRedirect,
} from "next/navigation";
import * as React from "react";
import { useLandingTransition } from "@/features/landing";

export const routing = {
  locales: ["id", "en"],
  defaultLocale: "id",
};

export function Link({
  href,
  children,
  onClick,
  ...props
}: React.ComponentProps<typeof NextLink>) {
  const transition = useLandingTransition();

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (!event.defaultPrevented && transition) {
      transition.handleLinkClick(event, href);
    }
  };

  return (
    <NextLink href={href} onClick={handleClick} {...props}>
      {children}
    </NextLink>
  );
}

export function useRouter() {
  return useNextRouter();
}

export function usePathname() {
  return useNextPathname();
}

export function redirect(url: string) {
  return nextRedirect(url);
}

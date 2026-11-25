"use client";

import NextLink from "next/link";
import {
  useRouter as useNextRouter,
  usePathname as useNextPathname,
  redirect as nextRedirect,
} from "next/navigation";
import * as React from "react";

export const routing = {
  locales: ["id", "en"],
  defaultLocale: "id",
};

export function Link({
  href,
  children,
  ...props
}: React.ComponentProps<typeof NextLink>) {
  return (
    <NextLink href={href} {...props}>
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

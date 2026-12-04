"use client";

import * as React from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient, queryClient } from "@/shared/lib/queryClient";
import { SessionProvider } from "./session";
import { PortalShellProvider } from "@/components/layout/AppShell";
import {
  LandingSmoothScrollProvider,
  LandingTransitionProvider,
} from "@/features/landing";
import { ToastProvider } from "@/shared/ui/toast";

function getQueryClient() {
  if (typeof window === "undefined") {
    return createQueryClient();
  }
  return queryClient;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const client = getQueryClient();

  return (
    <QueryClientProvider client={client}>
      <SessionProvider>
        <ToastProvider>
          <LandingSmoothScrollProvider>
            <LandingTransitionProvider>
              <PortalShellProvider>{children}</PortalShellProvider>
            </LandingTransitionProvider>
          </LandingSmoothScrollProvider>
        </ToastProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
}

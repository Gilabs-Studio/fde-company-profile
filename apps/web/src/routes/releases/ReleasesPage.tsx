"use client";

import * as React from "react";
import { useRouter } from "@/i18n/routing";
import { ReleasesListView, useReleases, type Release } from "@/features/releases";
import { AppShell } from "@/components/layout/AppShell";

export function DeliveryReleasesPage() {
  const router = useRouter();
  const { releases, isLoading, isError, refetch } = useReleases();

  const handleSelectRelease = (rel: Release) => {
    router.push(`/releases/${rel.id}`);
  };

  return (
    <AppShell>
      <ReleasesListView
        releases={releases || []}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => refetch()}
        onSelectRelease={handleSelectRelease}
      />
    </AppShell>
  );
}

export const ReleasesPage = DeliveryReleasesPage;

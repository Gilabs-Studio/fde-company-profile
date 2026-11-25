"use client";

import * as React from "react";
import { useRouter } from "@/i18n/routing";
import { ReleaseDetailView, useReleases, type Release } from "@/features/releases";
import { AppShell } from "@/components/layout/AppShell";

export function DeliveryDetailPage({ params }: { params?: { id: string } }) {
  const router = useRouter();
  const { releases } = useReleases();

  const release = (releases || []).find((r: Release) => r.id === params?.id) || {
    id: params?.id || "rel-1",
    org_id: "org-1",
    title: "Release v1.0.0",
    summary: "Rilis fitur perdana portal engineering.",
    period_start: "2026-11-01",
    period_end: "2026-11-15",
    status: "published" as const,
    published_at: "2026-11-15T10:00:00Z",
    created_by: "eng-1",
    created_at: "2026-11-15T10:00:00Z",
    updated_at: "2026-11-15T10:00:00Z",
    items: [],
  };

  return (
    <AppShell>
      <ReleaseDetailView release={release} onBack={() => router.push("/releases")} />
    </AppShell>
  );
}

export const ReleaseDetailPage = DeliveryDetailPage;

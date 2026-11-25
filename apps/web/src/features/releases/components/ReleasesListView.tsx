import * as React from "react";
import { PackageCheck, RotateCcw } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ReleaseCard } from "./ReleaseCard";
import type { Release } from "../types/releases.types";

export interface ReleasesListViewProps {
  releases: Release[];
  isLoading: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onSelectRelease: (release: Release) => void;
}

export function ReleasesListView({
  releases,
  isLoading,
  isError = false,
  onRetry,
  onSelectRelease,
}: ReleasesListViewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-foreground tracking-tight">Delivery</h1>
        <p className="text-xs text-muted-foreground">Riwayat rilis dan pengiriman deliverable</p>
      </div>

      <div className="threads-container overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-xs text-destructive">Gagal memuat daftar pengiriman.</p>
            {onRetry && (
              <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                Coba Lagi
              </Button>
            )}
          </div>
        ) : releases.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<PackageCheck className="h-6 w-6 text-link" />}
              title="Belum ada pengiriman"
              description="Semua deliverable rilis yang diselesaikan engineer akan terdokumentasi di sini."
            />
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {releases.map((rel) => (
              <ReleaseCard key={rel.id} release={rel} onClick={onSelectRelease} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

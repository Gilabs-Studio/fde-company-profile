import * as React from "react";
import { PackageCheck } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { ReleaseCard } from "./ReleaseCard";
import type { Release } from "../types/releases.types";

export interface ReleasesListViewProps {
  releases: Release[];
  isLoading: boolean;
  onSelectRelease: (release: Release) => void;
}

export function ReleasesListView({ releases, isLoading, onSelectRelease }: ReleasesListViewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-foreground tracking-tight">Delivery</h1>
        <p className="text-xs text-muted-foreground">Riwayat rilis dan pengiriman deliverable</p>
      </div>

      <div className="space-y-2">
        {isLoading ? (
          <div className="p-8 text-center text-xs text-muted-foreground animate-pulse">
            Memuat pengiriman...
          </div>
        ) : releases.length === 0 ? (
          <EmptyState
            icon={<PackageCheck className="h-6 w-6 text-primary" />}
            title="Belum ada pengiriman"
            description="Semua deliverable rilis yang diselesaikan engineer akan terdokumentasi di sini."
          />
        ) : (
          releases.map((rel) => (
            <ReleaseCard key={rel.id} release={rel} onClick={onSelectRelease} />
          ))
        )}
      </div>
    </div>
  );
}

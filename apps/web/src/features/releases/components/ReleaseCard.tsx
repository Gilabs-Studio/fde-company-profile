import * as React from "react";
import { ChevronRight } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import type { Release } from "../types/releases.types";

export interface ReleaseCardProps {
  release: Release;
  onClick?: (release: Release) => void;
}

export function ReleaseCard({ release, onClick }: ReleaseCardProps) {
  return (
    <div
      onClick={() => onClick?.(release)}
      className="group flex items-center justify-between p-4 rounded-xl bg-card hover:bg-secondary/60 transition-all duration-200 cursor-pointer select-none"
    >
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-2.5">
          <h4 className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors truncate">
            {release.title}
          </h4>
          <StatusBadge
            status={release.status === "published" ? "active" : "draft"}
            label={release.status === "published" ? "Terkirim" : "Draf"}
          />
        </div>
        <div className="text-xs text-muted-foreground truncate">
          {release.period_start} — {release.period_end} • {release.items?.length || 0} deliverable
        </div>
      </div>

      <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0 ml-3" />
    </div>
  );
}

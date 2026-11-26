import * as React from "react";
import { StatusBadge } from "@/components/ui/badge";
import type { RequestItem } from "../types/request.types";

export interface RequestCardProps {
  request: RequestItem;
  onClick?: (request: RequestItem) => void;
}

export function RequestCard({ request, onClick }: RequestCardProps) {
  const styleLabel = request.ui_style || "modern";
  const colorLabel = request.color_theme || "obsidian";
  const roadmapCount = request.roadmap_items?.length || 0;
  const roadmapDoneCount = request.roadmap_items?.filter((i) => i.done).length || 0;

  return (
    <button
      type="button"
      onClick={() => onClick?.(request)}
      className="w-full text-left group flex items-center justify-between p-4 hover:bg-surface-raised transition-colors cursor-pointer select-none gap-4"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <span className="text-xs font-mono text-muted-foreground shrink-0">
          #{request.request_number || "REQ"}
        </span>
        <div className="min-w-0 space-y-0.5">
          <h4 className="text-xs font-semibold text-foreground truncate group-hover:text-link transition-colors">
            {request.title}
          </h4>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground capitalize">
            <span>{request.kind} • {request.priority}</span>
            <span>• {styleLabel} / {colorLabel}</span>
            {roadmapCount > 0 && (
              <span className="normal-case tabular-nums">
                • {roadmapDoneCount}/{roadmapCount} fitur
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {request.estimated_duration ? (
          <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-success-subtle text-success">
            {request.estimated_duration}
          </span>
        ) : (
          <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-warning-subtle text-warning">
            Menunggu Estimasi
          </span>
        )}
        <StatusBadge status={request.status} />
      </div>
    </button>
  );
}

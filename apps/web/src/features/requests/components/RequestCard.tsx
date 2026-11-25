import * as React from "react";
import { StatusBadge } from "@/components/ui/badge";
import type { RequestItem } from "../types/request.types";

export interface RequestCardProps {
  request: RequestItem;
  onClick?: (request: RequestItem) => void;
}

export function RequestCard({ request, onClick }: RequestCardProps) {
  return (
    <button
      type="button"
      onClick={() => onClick?.(request)}
      className="w-full text-left group flex items-center justify-between p-4 hover:bg-surface-raised transition-colors cursor-pointer select-none"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <span className="text-xs font-mono text-muted-foreground shrink-0">
          #{request.request_number || "REQ"}
        </span>
        <div className="min-w-0">
          <h4 className="text-xs font-semibold text-foreground truncate group-hover:text-link transition-colors">
            {request.title}
          </h4>
          <span className="text-xs text-muted-foreground capitalize">
            {request.kind} • {request.priority}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0 ml-4">
        <StatusBadge status={request.status} />
      </div>
    </button>
  );
}

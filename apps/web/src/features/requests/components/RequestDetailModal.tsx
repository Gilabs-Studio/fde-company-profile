import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateID } from "@/shared/lib/format";
import type { RequestItem } from "../types/request.types";

export interface RequestDetailModalProps {
  request: RequestItem | null;
  onClose: () => void;
}

export function RequestDetailModal({ request, onClose }: RequestDetailModalProps) {
  if (!request) return null;

  return (
    <Modal
      isOpen={Boolean(request)}
      onClose={onClose}
      title={`#${request.request_number} ${request.title}`}
      description={`Diajukan pada ${formatDateID(request.created_at)} oleh ${request.requested_by_name || "Tim"}`}
    >
      <div className="space-y-4 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={request.status} />
          <Badge variant="secondary" className="capitalize">
            {request.kind}
          </Badge>
          <Badge variant="outline" className="capitalize">
            Prioritas: {request.priority}
          </Badge>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-foreground">Deskripsi</div>
          <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
            {request.description || "Tidak ada deskripsi tambahan."}
          </p>
        </div>

        {request.acceptance_criteria && request.acceptance_criteria !== "-" && (
          <div className="space-y-1.5 pt-2 border-t border-border/40">
            <div className="text-xs font-semibold text-foreground">Acceptance Criteria</div>
            <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {request.acceptance_criteria}
            </p>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}

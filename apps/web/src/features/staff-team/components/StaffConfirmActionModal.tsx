import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

export interface StaffConfirmActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  isLoading?: boolean;
  errorMessage?: string | null;
  onConfirm: () => Promise<unknown> | void;
}

export function StaffConfirmActionModal({
  isOpen,
  onClose,
  title,
  description,
  confirmLabel,
  destructive = false,
  isLoading = false,
  errorMessage,
  onConfirm,
}: StaffConfirmActionModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <div className="space-y-4">
        {errorMessage && (
          <div role="alert" className="p-3 rounded-xl bg-danger-subtle text-destructive text-xs">
            {errorMessage}
          </div>
        )}

        <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            autoFocus
            onClick={onClose}
            className="min-h-[44px] sm:min-h-9"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant={destructive ? "destructive" : "default"}
            size="sm"
            isLoading={isLoading}
            onClick={() => void onConfirm()}
            className="min-h-[44px] sm:min-h-9"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  className,
}: ModalProps) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const titleId = React.useId();
  const pressedOutsideRef = React.useRef(false);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.setAttribute("closedby", "any");

    if (isOpen) {
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
      }
    } else if (dialog.open) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
  }, [isOpen]);

  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const rect = dialog.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? "Dialog" : undefined}
      onClose={() => {
        if (isOpen) onClose();
      }}
      onPointerDown={(e) => {
        const dialog = dialogRef.current;
        if (!dialog || !isOpen) return;
        pressedOutsideRef.current = isOutsideDialog(e, dialog);
      }}
      onPointerUp={(e) => {
        const dialog = dialogRef.current;
        if (!dialog || !isOpen) return;
        const wasOutside = pressedOutsideRef.current;
        pressedOutsideRef.current = false;
        if (wasOutside && isOutsideDialog(e, dialog)) {
          onClose();
        }
      }}
      className={cn(
        "m-auto w-full max-w-lg rounded-2xl border border-border bg-popover p-6 text-popover-foreground shadow-2xl",
        !isOpen && "hidden",
        className
      )}
    >
      {isOpen ? (
        <div className="relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="absolute right-0 top-0 flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          {title && (
            <div className="mb-4 pr-9 space-y-1">
              <h1 id={titleId} className="text-base font-bold text-foreground tracking-tight">
                {title}
              </h1>
              {description && <p className="text-xs text-muted-foreground">{description}</p>}
            </div>
          )}

          <div>{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}

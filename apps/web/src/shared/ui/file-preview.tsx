"use client";

import * as React from "react";
import { FileArchive, FileText, Image as ImageIcon, RefreshCw, X, ZoomIn } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { formatBytes } from "@/shared/lib/format";
import { ProgressiveImage } from "@/shared/ui/progressive-image";

export interface FileUploadPreviewProps {
  file: File | null;
  previewUrl?: string | null;
  onRemove?: () => void;
  onReplace?: () => void;
  onZoomImage?: (url: string, name: string) => void;
  compact?: boolean;
  className?: string;
}

function isImageFile(file: File): boolean {
  if (file.type && file.type.startsWith("image/")) return true;
  return /\.(png|jpe?g|webp|gif|avif|svg)$/i.test(file.name);
}

function getFileExtLabel(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith(".tar.gz")) return "TAR.GZ";
  const idx = lower.lastIndexOf(".");
  if (idx === -1 || idx === lower.length - 1) return "FILE";
  return lower.slice(idx + 1).toUpperCase();
}

export function FileUploadPreview({
  file,
  previewUrl: externalPreviewUrl,
  onRemove,
  onReplace,
  onZoomImage,
  compact = false,
  className,
}: FileUploadPreviewProps) {
  const [objectUrl, setObjectUrl] = React.useState<string | null>(null);

  const isImg = Boolean(
    externalPreviewUrl || (file && isImageFile(file))
  );

  React.useEffect(() => {
    if (!file || !isImageFile(file) || externalPreviewUrl) {
      setObjectUrl(null);
      return;
    }
    if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
      setObjectUrl(null);
      return;
    }
    let created: string | null = null;
    try {
      created = URL.createObjectURL(file);
      setObjectUrl(created);
    } catch {
      setObjectUrl(null);
    }
    return () => {
      if (created && typeof URL.revokeObjectURL === "function") {
        URL.revokeObjectURL(created);
      }
    };
  }, [file, externalPreviewUrl]);

  if (!file && !externalPreviewUrl) return null;

  const activeUrl = externalPreviewUrl || objectUrl;
  const fileName = file?.name || "Pratinjau Media";
  const fileSize = file ? formatBytes(file.size) : null;
  const isPdf = file ? file.type === "application/pdf" || /\.pdf$/i.test(file.name) : false;

  if (isImg) {
    return (
      <div
        className={cn(
          "rounded-xl border border-border bg-surface-sunken overflow-hidden",
          className
        )}
      >
        <div className={cn("relative flex items-center justify-center bg-surface-sunken", compact ? "h-28" : "max-h-48 min-h-28")}>
          {activeUrl ? (
            <ProgressiveImage
              src={activeUrl}
              alt={`Pratinjau ${fileName}`}
              decoding="async"
              wrapperClassName={cn("w-full flex items-center justify-center", compact ? "h-28" : "max-h-48")}
              className={cn(
                "w-full object-contain",
                compact ? "h-28" : "max-h-48"
              )}
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1 py-6 text-muted-foreground">
              <ImageIcon className="h-6 w-6" aria-hidden="true" />
              <span className="text-xs">Pratinjau gambar siap</span>
            </div>
          )}

          {activeUrl && onZoomImage && (
            <button
              type="button"
              onClick={() => onZoomImage(activeUrl, fileName)}
              aria-label={`Perbesar ${fileName}`}
              className="absolute top-2 left-2 h-8 w-8 rounded-lg bg-popover/90 border border-border text-foreground hover:bg-secondary flex items-center justify-center transition-colors cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Hapus ${fileName}`}
              className="absolute top-2 right-2 h-8 w-8 rounded-lg bg-popover/90 border border-border text-muted-foreground hover:text-destructive flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="px-3 py-2 border-t border-border/60 bg-surface-raised flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <div className="font-medium text-foreground truncate">{fileName}</div>
            {fileSize && (
              <div className="text-muted-foreground tabular-nums">{fileSize}</div>
            )}
          </div>
          {onReplace && (
            <button
              type="button"
              onClick={onReplace}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-foreground font-medium shrink-0 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>Ganti</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-surface-raised p-3 flex items-center justify-between gap-3",
        className
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="h-9 w-9 rounded-lg bg-info-subtle text-info flex items-center justify-center shrink-0">
          {isPdf ? (
            <FileText className="h-4 w-4" aria-hidden="true" />
          ) : (
            <FileArchive className="h-4 w-4" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-medium text-foreground truncate">{fileName}</div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
            <span className="px-1.5 py-0.5 rounded bg-secondary text-foreground font-medium">
              {getFileExtLabel(fileName)}
            </span>
            {fileSize && <span>{fileSize}</span>}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {onReplace && (
          <button
            type="button"
            onClick={onReplace}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            <span>Ganti</span>
          </button>
        )}
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Hapus ${fileName}`}
            className="h-8 w-8 rounded-lg border border-border text-muted-foreground hover:text-destructive hover:bg-danger-subtle flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

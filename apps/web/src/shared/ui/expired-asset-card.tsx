import * as React from "react";
import { cn } from "@/shared/lib/cn";
import { formatDateID, formatRemainingDaysID } from "@/shared/lib/format";

export interface ExpiredAssetCardProps {
  originalName: string;
  category?: string;
  createdAt?: string | null;
  purgedAt?: string | null;
  expiresAt?: string | null;
  dbPurgeAt?: string | null;
  compact?: boolean;
  className?: string;
}

export function ExpiredAssetCard({
  originalName,
  category,
  createdAt,
  purgedAt,
  expiresAt,
  dbPurgeAt,
  compact = false,
  className,
}: ExpiredAssetCardProps) {
  const purgedTimestamp = purgedAt || expiresAt;
  const isSource = category === "source_code";

  return (
    <div
      className={cn(
        "rounded-xl border border-dashed border-border-strong bg-surface-raised/80 text-muted-foreground",
        compact ? "p-3 flex items-center gap-3" : "p-5 flex flex-col items-center text-center gap-3",
        className
      )}
    >
      {/* Dedicated Architectural SVG for Auto-Purged Media/Source Code */}
      <svg
        viewBox="0 0 88 72"
        fill="none"
        aria-hidden="true"
        className={cn("shrink-0 text-muted-foreground", compact ? "h-12 w-14" : "h-20 w-24")}
      >
        <rect
          x="8"
          y="10"
          width="54"
          height="52"
          rx="8"
          className="fill-surface stroke-border-strong"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <path
          d="M20 44L31 32L41 41L48 35L55 44"
          className="stroke-border-strong"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="27" cy="24" r="3.5" className="fill-muted stroke-border-strong" strokeWidth="1.2" />
        <circle cx="64" cy="50" r="14" className="fill-surface-raised stroke-border-strong" strokeWidth="1.5" />
        <path
          d="M64 43V50.5L68.5 53"
          className="stroke-warning"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M55 19L73 37M73 19L55 37"
          className="stroke-muted-foreground"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.45"
        />
      </svg>

      <div className={cn("min-w-0 space-y-1", compact ? "flex-1 text-left" : "max-w-md")}>
        <div className="text-xs font-semibold text-foreground truncate">
          {originalName}
        </div>
        <p className="text-xs leading-relaxed">
          {isSource
            ? "Arsip dihapus otomatis dari storage."
            : "Media dihapus otomatis dari storage."}
        </p>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-subtle tabular-nums pt-0.5">
          {createdAt && <span>Unggah: {formatDateID(createdAt)}</span>}
          {purgedTimestamp && <span>Hapus storage: {formatDateID(purgedTimestamp)}</span>}
          {dbPurgeAt && (
            <span>
              Hapus DB: {formatDateID(dbPurgeAt)} ({formatRemainingDaysID(dbPurgeAt, "segera")})
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

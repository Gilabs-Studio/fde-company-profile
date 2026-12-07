import * as React from "react";
import { cn } from "@/shared/lib/cn";
import {
  getKindLabel,
  getPriorityMeta,
  getUIStyleLabel,
  resolveProjectPalette,
} from "@/shared/lib/projectMeta";

export interface ProjectBriefMetaProps {
  priority?: string;
  uiStyle?: string;
  uiStyleNote?: string;
  colorTheme?: string;
  secondaryColor?: string;
  accentColor?: string;
  kind?: string;
  compact?: boolean;
  className?: string;
}

export function ProjectBriefMeta({
  priority,
  uiStyle,
  uiStyleNote,
  colorTheme,
  secondaryColor,
  accentColor,
  kind,
  compact = false,
  className,
}: ProjectBriefMetaProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const priorityMeta = getPriorityMeta(priority);
  const styleLabel = getUIStyleLabel(uiStyle);
  const kindLabel = kind ? getKindLabel(kind) : null;
  const palette = React.useMemo(
    () => resolveProjectPalette(colorTheme, secondaryColor, accentColor),
    [accentColor, colorTheme, secondaryColor]
  );

  React.useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.style.setProperty("--preview-dominant", palette.dominant.hex);
    el.style.setProperty("--preview-secondary", palette.secondary.hex);
    el.style.setProperty("--preview-accent", palette.accent.hex);
  }, [palette.accent.hex, palette.dominant.hex, palette.secondary.hex]);

  const trimmedStyleNote = uiStyleNote?.trim() || "";
  const showCustomNote = (uiStyle || "").trim().toLowerCase() === "custom" && Boolean(trimmedStyleNote);

  if (compact) {
    return (
      <div
        ref={containerRef}
        className={cn(
          "flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground",
          className
        )}
      >
        <span
          className={cn(
            "inline-flex items-center px-1.5 py-0.5 rounded-md font-medium",
            priorityMeta.badgeClass
          )}
        >
          Prioritas: {priorityMeta.label}
        </span>

        {kindLabel && (
          <span className="px-1.5 py-0.5 rounded-md bg-secondary text-foreground">
            {kindLabel}
          </span>
        )}

        <span
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-secondary text-foreground max-w-56"
          title={showCustomNote ? `${styleLabel}: ${trimmedStyleNote}` : styleLabel}
        >
          <span className="shrink-0">Gaya: {styleLabel}</span>
          {showCustomNote && (
            <span className="truncate text-muted-foreground">({trimmedStyleNote})</span>
          )}
        </span>

        <span
          className="inline-flex items-center gap-1.5"
          title={`Dominan: ${palette.dominant.hex} · Sekunder: ${palette.secondary.hex} · Aksen: ${palette.accent.hex}`}
        >
          <span className="inline-flex items-center gap-1">
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-sm border border-border preview-color-swatch preview-swatch-dominant shrink-0"
            />
            <span className="font-mono text-foreground">{palette.dominant.displayCode}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-sm border border-border preview-color-swatch preview-swatch-secondary shrink-0"
            />
            <span className="font-mono text-foreground">{palette.secondary.displayCode}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-sm border border-border preview-color-swatch preview-swatch-accent shrink-0"
            />
            <span className="font-mono text-foreground">{palette.accent.displayCode}</span>
          </span>
        </span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        "rounded-xl border border-border/70 bg-surface-raised/70 p-3 space-y-2 text-xs",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium",
            priorityMeta.badgeClass
          )}
        >
          <span>Prioritas: {priorityMeta.label}</span>
        </span>

        {kindLabel && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-secondary text-foreground font-medium">
            Jenis: {kindLabel}
          </span>
        )}

        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-secondary text-foreground font-medium">
          Gaya: {styleLabel}
        </span>

        <div
          className="flex flex-wrap items-center gap-2.5 sm:ml-auto"
          aria-label="Palet warna project"
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 rounded-sm border border-border preview-color-swatch preview-swatch-dominant shrink-0"
            />
            <span className="text-muted-foreground">Dominan:</span>
            <span className="font-mono text-foreground">{palette.dominant.hex}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 rounded-sm border border-border preview-color-swatch preview-swatch-secondary shrink-0"
            />
            <span className="text-muted-foreground">Sekunder:</span>
            <span className="font-mono text-foreground">{palette.secondary.hex}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 rounded-sm border border-border preview-color-swatch preview-swatch-accent shrink-0"
            />
            <span className="text-muted-foreground">Aksen:</span>
            <span className="font-mono text-foreground">{palette.accent.hex}</span>
          </span>
        </div>
      </div>

      {showCustomNote && (
        <div className="px-2.5 py-2 rounded-lg border border-border/60 bg-surface text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Catatan Gaya Kustom: </span>
          <span>{trimmedStyleNote}</span>
        </div>
      )}
    </div>
  );
}

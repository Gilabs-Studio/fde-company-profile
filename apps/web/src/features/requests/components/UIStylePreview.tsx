import * as React from "react";
import { cn } from "@/shared/lib/cn";
import type { ColorTheme, RequestKind, UIStyle } from "../types/request.types";

export interface UIStylePreviewProps {
  uiStyle: UIStyle;
  colorTheme: ColorTheme;
  title?: string;
  kind?: RequestKind;
}

const STYLE_LABELS: Record<UIStyle, string> = {
  clean: "Clean",
  modern: "Modern",
  maximal: "Maximal",
  normal: "Normal / Old School",
};

const KIND_LABELS: Record<RequestKind, string> = {
  feature: "Fitur",
  bug: "Bug",
  improvement: "Peningkatan",
  integration: "Integrasi",
  question: "Konsultasi",
};

const MINI_NAV_ITEMS = ["Ringkasan", "Data", "Laporan", "Pengaturan"] as const;

function isCustomHex(value: string): boolean {
  return value.length === 7 && value.charCodeAt(0) === 35;
}

function getContrastToken(hexColor: string): string {
  const r = parseInt(hexColor.slice(1, 3), 16) / 255;
  const g = parseInt(hexColor.slice(3, 5), 16) / 255;
  const b = parseInt(hexColor.slice(5, 7), 16) / 255;
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance > 0.54 ? "var(--preview-ink-dark)" : "var(--preview-ink-light)";
}

export function UIStylePreview({
  uiStyle,
  colorTheme,
  title,
  kind = "feature",
}: UIStylePreviewProps) {
  const previewRef = React.useRef<HTMLDivElement>(null);
  const previewTitle = title && title.trim().length > 0 ? title.trim() : "Aplikasi Bisnis";
  const styleName = STYLE_LABELS[uiStyle];
  const kindLabel = KIND_LABELS[kind] || "Fitur";

  const customHex = isCustomHex(colorTheme) ? colorTheme : null;

  React.useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    if (customHex) {
      el.style.setProperty("--preview-accent", customHex);
      el.style.setProperty("--preview-accent-fg", getContrastToken(customHex));
    } else {
      el.style.removeProperty("--preview-accent");
      el.style.removeProperty("--preview-accent-fg");
    }
  }, [customHex]);

  const isNormal = uiStyle === "normal";
  const isClean = uiStyle === "clean";
  const isMaximal = uiStyle === "maximal";

  return (
    <div
      ref={previewRef}
      data-preview-color={customHex ? "custom" : colorTheme}
      data-preview-style={uiStyle}
      aria-label={`Pratinjau gaya ${styleName}`}
      className={cn(
        "preview-frame overflow-hidden transition-colors duration-200",
        isClean
          ? "bg-background"
          : isNormal
          ? "border border-border-strong bg-surface-raised"
          : "border border-border bg-surface-sunken"
      )}
    >
      {/* Mini App Top Bar (hidden divider for genuinely clean borderless style) */}
      <div
        className={cn(
          "px-3.5 py-2.5 flex items-center justify-between gap-2",
          isClean
            ? "bg-transparent"
            : isNormal
            ? "border-b border-border-strong bg-surface-raised"
            : "border-b border-border/70 bg-surface"
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2.5 w-2.5 rounded-full preview-swatch shrink-0" />
          <span className="text-xs font-semibold text-foreground truncate">
            {previewTitle}
          </span>
        </div>
        <span
          className={cn(
            "text-xs px-2 py-0.5 shrink-0",
            isNormal
              ? "border border-border bg-surface text-foreground"
              : "rounded-full bg-secondary text-muted-foreground"
          )}
        >
          {styleName}
        </span>
      </div>

      {/* Consistent App Layout: Left Sidebar + Right Simple Dashboard */}
      <div
        className={cn(
          "grid grid-cols-1 sm:grid-cols-12 min-h-72",
          isClean ? "bg-background gap-3 px-2 pb-2" : "bg-surface"
        )}
      >
        {/* Mini Sidebar: Borderless in clean mode like thread-management */}
        <aside
          aria-label="Contoh Sidebar"
          className={cn(
            "sm:col-span-4 flex flex-col justify-between p-3",
            isClean
              ? "bg-transparent border-0"
              : isNormal
              ? "border-b sm:border-b-0 sm:border-r border-border-strong bg-surface-sunken"
              : "border-b sm:border-b-0 sm:border-r border-border/70 bg-surface-raised/60"
          )}
        >
          <div className="space-y-1">
            {!isClean && (
              <div className="px-2 pb-2 text-xs font-medium text-muted-foreground">Menu</div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-1 gap-1">
              {MINI_NAV_ITEMS.map((navLabel, idx) => {
                const isActive = idx === 0;
                return (
                  <div
                    key={navLabel}
                    className={cn(
                      "px-2.5 py-1.5 text-xs flex items-center justify-between gap-2",
                      isNormal ? "border" : "rounded-lg",
                      isActive
                        ? isMaximal
                          ? "preview-accent-bg font-semibold border-transparent"
                          : isClean
                          ? "bg-muted text-foreground font-semibold"
                          : isNormal
                          ? "preview-accent-bg border-border-strong font-semibold"
                          : "preview-accent-soft border font-semibold"
                        : isNormal
                        ? "border-border/50 bg-surface text-muted-foreground"
                        : "border-transparent text-muted-foreground"
                    )}
                  >
                    <span className="truncate">{navLabel}</span>
                    {isActive && !isMaximal && !isNormal && (
                      <span className="h-1.5 w-1.5 rounded-full preview-swatch shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {!isClean && (
            <div
              className={cn(
                "hidden sm:flex items-center justify-between px-2.5 py-2 mt-4 text-xs",
                isNormal
                  ? "border border-border bg-surface text-muted-foreground"
                  : "rounded-lg bg-secondary/70 text-muted-foreground"
              )}
            >
              <span className="truncate">{kindLabel}</span>
              <span className="preview-accent-text font-semibold">v1</span>
            </div>
          )}
        </aside>

        {/* Mini Dashboard Canvas */}
        <div
          className={cn(
            "sm:col-span-8 flex flex-col justify-between",
            isClean
              ? "threads-container p-4 space-y-4"
              : isNormal
              ? "p-3 space-y-3"
              : "p-3.5 space-y-3"
          )}
        >
          {/* Style-driven Dashboard Header / Hero */}
          {isMaximal ? (
            <div className="preview-accent-bg rounded-xl p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs opacity-85">{kindLabel}</div>
                <div className="text-sm font-bold truncate">Dashboard Utama</div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-background/20 text-xs font-semibold shrink-0">
                + Aksi
              </span>
            </div>
          ) : (
            <div
              className={cn(
                "flex items-center justify-between gap-2 pb-2.5",
                isClean
                  ? "border-b border-border/30"
                  : isNormal
                  ? "border-b border-border-strong"
                  : "border-b border-border/60"
              )}
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-foreground truncate">
                  {isNormal ? "[DASHBOARD] Ringkasan" : "Ringkasan"}
                </div>
                <div className="text-xs text-muted-foreground truncate">{previewTitle}</div>
              </div>
              <span
                className={cn(
                  "px-2.5 py-1 text-xs font-medium shrink-0 preview-accent-bg",
                  isNormal ? "border border-border-strong" : "rounded-lg"
                )}
              >
                + Baru
              </span>
            </div>
          )}

          {/* Consistent 3 KPI Strip */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Aktif", value: "24", accent: false },
              { label: "Target", value: "94%", accent: true },
              { label: "Selesai", value: "18", accent: false },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className={cn(
                  "p-2.5 space-y-1",
                  isNormal
                    ? "border border-border-strong bg-surface-raised"
                    : isMaximal
                    ? "rounded-xl border preview-accent-border bg-surface-raised"
                    : isClean
                    ? "rounded-xl bg-surface-raised/40 border border-border/30"
                    : "rounded-lg border border-border bg-surface-raised"
                )}
              >
                <div className="text-xs text-muted-foreground">{kpi.label}</div>
                <div
                  className={cn(
                    "text-sm font-bold tabular-nums",
                    kpi.accent ? "preview-accent-text" : "text-foreground"
                  )}
                >
                  {kpi.value}
                </div>
              </div>
            ))}
          </div>

          {/* Consistent Activity / Table Block */}
          <div
            className={cn(
              "overflow-hidden text-xs",
              isNormal
                ? "border border-border-strong bg-surface divide-y divide-border"
                : isClean
                ? "divide-y divide-border/30 bg-transparent"
                : "border border-border rounded-lg divide-y divide-border/60 bg-surface-raised/40"
            )}
          >
            <div className="px-3 py-2 flex items-center justify-between gap-2">
              <span className="text-foreground font-medium truncate">Modul Utama</span>
              <span
                className={cn(
                  "px-2 py-0.5 text-xs shrink-0",
                  isNormal
                    ? "border border-border bg-surface-raised preview-accent-text font-semibold"
                    : isMaximal
                    ? "rounded-full preview-accent-bg font-medium"
                    : "rounded-full preview-accent-soft border"
                )}
              >
                Aktif
              </span>
            </div>
            <div className="px-3 py-2 flex items-center justify-between gap-2">
              <span className="text-muted-foreground truncate">Integrasi Data</span>
              <span className="tabular-nums text-foreground">Siap</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

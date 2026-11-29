import * as React from "react";
import {
  Bell,
  CheckCircle2,
  Command,
  Layers,
  LayoutDashboard,
  LineChart,
  Plus,
  Settings,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { cn } from "@/shared/lib/cn";
import type { ColorTheme, RequestKind, UIStyle } from "../types/request.types";

export interface UIStylePreviewMilestone {
  id: string;
  title: string;
  kind?: RequestKind;
  description?: string;
}

export interface UIStylePreviewProps {
  uiStyle: UIStyle;
  uiStyleNote?: string;
  colorTheme: ColorTheme;
  secondaryColor?: ColorTheme;
  accentColor?: ColorTheme;
  title?: string;
  kind?: RequestKind;
  roadmapItems?: UIStylePreviewMilestone[];
}

type PreviewTab = "overview" | "analytics" | "features" | "settings";

const STYLE_LABELS: Record<UIStyle, string> = {
  normal: "Normal",
  clean: "Clean",
  modern: "Modern",
  maximal: "Maximal",
  glassmorphic: "Glassmorphic",
  clay: "Clay",
  custom: "Kustom",
};

const KIND_LABELS: Record<RequestKind, string> = {
  feature: "Fitur",
  bug: "Bug",
  improvement: "Peningkatan",
  integration: "Integrasi",
  question: "Konsultasi",
};

const PREVIEW_TABS: Array<{ id: PreviewTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard },
  { id: "analytics", label: "Analitik", icon: LineChart },
  { id: "features", label: "Modul Fitur", icon: Layers },
  { id: "settings", label: "Pengaturan", icon: Settings },
];

function hex(body: string): string {
  return String.fromCharCode(35) + body;
}

const PRESET_DOMINANT_MAP: Record<string, string> = {
  obsidian: hex("121316"),
  blue: hex("0f172a"),
  emerald: hex("06201a"),
  amber: hex("1c150c"),
  rose: hex("1f1116"),
  violet: hex("171124"),
};

const PRESET_SECONDARY_MAP: Record<string, string> = {
  obsidian: hex("1b1d22"),
  blue: hex("1e293b"),
  emerald: hex("0d2f27"),
  amber: hex("2b2114"),
  rose: hex("2e1820"),
  violet: hex("231b38"),
};

const PRESET_ACCENT_MAP: Record<string, string> = {
  obsidian: hex("f3f5f7"),
  blue: hex("3b82f6"),
  emerald: hex("10b981"),
  amber: hex("f59e0b"),
  rose: hex("f43f5e"),
  violet: hex("8b5cf6"),
};

function isHexColor(value?: string): value is string {
  return Boolean(value && value.length === 7 && value.charCodeAt(0) === 35);
}

function resolveColorHex(value: string | undefined, fallbackMap: Record<string, string>, fallbackHex: string): string {
  if (!value) return fallbackHex;
  if (isHexColor(value)) return value;
  return fallbackMap[value] ?? fallbackHex;
}

function getContrastHex(hexColor: string): string {
  const r = parseInt(hexColor.slice(1, 3), 16) / 255;
  const g = parseInt(hexColor.slice(3, 5), 16) / 255;
  const b = parseInt(hexColor.slice(5, 7), 16) / 255;
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance > 0.56 ? hex("101114") : hex("f8fafc");
}

export function UIStylePreview({
  uiStyle,
  uiStyleNote = "",
  colorTheme,
  secondaryColor,
  accentColor,
  title,
  kind = "feature",
  roadmapItems = [],
}: UIStylePreviewProps) {
  const previewRef = React.useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = React.useState<PreviewTab>("overview");
  const [period, setPeriod] = React.useState<"weekly" | "monthly">("weekly");
  const [actionCount, setActionCount] = React.useState(0);
  const [completedPreviewIds, setCompletedPreviewIds] = React.useState<Record<string, boolean>>({});
  const [compactDensity, setCompactDensity] = React.useState(false);
  const [liveNotif, setLiveNotif] = React.useState(true);

  const previewTitle = title && title.trim().length > 0 ? title.trim() : "Aplikasi Bisnis";
  const styleName = STYLE_LABELS[uiStyle];
  const dominantHex = resolveColorHex(colorTheme, PRESET_DOMINANT_MAP, hex("121316"));
  const secondaryHex = resolveColorHex(secondaryColor, PRESET_SECONDARY_MAP, hex("1b1d22"));
  const accentHex = resolveColorHex(
    accentColor && accentColor.trim() ? accentColor : colorTheme,
    PRESET_ACCENT_MAP,
    hex("3b82f6")
  );

  React.useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    el.style.setProperty("--preview-dominant", dominantHex);
    el.style.setProperty("--preview-dominant-fg", getContrastHex(dominantHex));
    el.style.setProperty("--preview-secondary", secondaryHex);
    el.style.setProperty("--preview-secondary-fg", getContrastHex(secondaryHex));
    el.style.setProperty("--preview-accent", accentHex);
    el.style.setProperty("--preview-accent-fg", getContrastHex(accentHex));
  }, [dominantHex, secondaryHex, accentHex]);

  const displayedFeatures: UIStylePreviewMilestone[] =
    roadmapItems.length > 0
      ? roadmapItems
      : [
          {
            id: "sample-1",
            title: "Autentikasi & Hak Akses",
            kind,
            description: "Login pengguna, peran admin, dan sesi aman.",
          },
          {
            id: "sample-2",
            title: "Ringkasan Data Utama",
            kind: "improvement",
            description: "Filter cepat, metrik utama, dan ekspor laporan.",
          },
        ];

  const isNormal = uiStyle === "normal";
  const isClean = uiStyle === "clean";
  const isModern = uiStyle === "modern";
  const isMaximal = uiStyle === "maximal";
  const isGlass = uiStyle === "glassmorphic";
  const isClay = uiStyle === "clay";
  const isCustom = uiStyle === "custom";

  const surfaceCardClass = cn(
    "p-3.5 transition-all",
    isClean && "preview-clean-card rounded-xl border-0",
    isNormal && "preview-secondary-surface rounded-sm border preview-hairline",
    isModern && "preview-modern-card rounded-2xl",
    isMaximal && "preview-secondary-surface rounded-2xl border preview-hairline shadow-lg",
    isGlass && "preview-glass-panel rounded-2xl",
    isClay && "preview-clay-card border-0",
    isCustom && "preview-secondary-surface rounded-xl border preview-hairline"
  );

  const listRowClass = cn(
    "w-full flex items-center justify-between gap-2 px-2.5 py-2 text-left text-xs cursor-pointer transition-all",
    isClean && "preview-clean-row rounded-lg border-0 hover:opacity-85",
    isNormal && "rounded-sm border preview-hairline hover:opacity-90",
    isModern && "rounded-xl border preview-hairline bg-background/10 hover:opacity-90",
    isGlass && "preview-glass-pill rounded-xl hover:opacity-95",
    isClay && "rounded-xl border-0 preview-dominant-surface",
    (isMaximal || isCustom) && "rounded-lg border preview-hairline"
  );

  const toggleFeatureDone = (id: string) => {
    setCompletedPreviewIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div
      ref={previewRef}
      data-preview-style={uiStyle}
      data-preview-color={colorTheme}
      className={cn(
        "relative flex flex-col overflow-hidden min-h-128 preview-dominant-surface transition-all duration-200",
        isClean && "rounded-xl border-0",
        isNormal && "rounded-sm border preview-hairline",
        isModern && "preview-modern-spotlight rounded-2xl border preview-hairline shadow-md",
        isMaximal && "rounded-2xl border preview-hairline shadow-xl",
        isGlass && "preview-glass-backdrop rounded-2xl border preview-hairline shadow-xl p-2.5 gap-2.5",
        isClay && "rounded-2xl border preview-hairline shadow-md",
        isCustom && "rounded-xl border preview-hairline"
      )}
    >
      {/* Top Preview Window Chrome */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs",
          isClean && "preview-dominant-surface border-0",
          isNormal && "preview-secondary-surface border-b preview-hairline",
          isModern && "border-b preview-hairline backdrop-blur-sm",
          isMaximal && "preview-secondary-surface border-b preview-hairline",
          isGlass && "preview-glass-panel rounded-2xl",
          isClay && "preview-secondary-surface border-b preview-hairline",
          isCustom && "border-b preview-hairline"
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full preview-color-swatch preview-swatch-dominant border preview-hairline" />
            <span className="h-2.5 w-2.5 rounded-full preview-color-swatch preview-swatch-secondary border preview-hairline" />
            <span className="h-2.5 w-2.5 rounded-full preview-color-swatch preview-swatch-accent" />
          </div>
          <span className="font-semibold truncate">{previewTitle}</span>
          <span
            className={cn(
              "text-xs preview-muted-text px-2 py-0.5",
              isClean
                ? "preview-clean-row rounded-full"
                : isModern || isGlass
                ? "rounded-full border preview-hairline"
                : "border preview-hairline rounded-sm"
            )}
          >
            {styleName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isModern && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-full border preview-hairline text-xs preview-muted-text">
              <Command className="h-3 w-3" aria-hidden="true" />
              <span>K</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => setActionCount((c) => c + 1)}
            className={cn(
              "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-transform active:scale-95",
              isGlass
                ? "preview-glass-pill preview-accent-text rounded-full font-semibold"
                : isModern
                ? "preview-accent-bg rounded-full shadow-sm"
                : isClay
                ? "preview-accent-bg preview-clay-btn"
                : isNormal
                ? "preview-accent-bg rounded-sm"
                : "preview-accent-bg rounded-lg"
            )}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Aksi ({actionCount})</span>
          </button>
        </div>
      </div>

      {/* Interactive Workspace Canvas */}
      <div
        className={cn(
          "relative flex-1 grid grid-cols-1 sm:grid-cols-12",
          isGlass && "gap-2.5",
          isCustom && "select-none"
        )}
      >
        {/* Mini Preview Sidebar */}
        <aside
          className={cn(
            "sm:col-span-4 p-3 flex flex-col justify-between gap-4",
            isClean && "preview-dominant-surface border-0",
            isNormal && "preview-secondary-surface border-b sm:border-b-0 sm:border-r preview-hairline",
            isModern && "border-b sm:border-b-0 sm:border-r preview-hairline",
            isMaximal && "preview-secondary-surface border-b sm:border-b-0 sm:border-r preview-hairline",
            isGlass && "preview-glass-panel rounded-2xl",
            isClay && "preview-secondary-surface border-b sm:border-b-0 sm:border-r preview-hairline",
            isCustom && "preview-secondary-surface border-b sm:border-b-0 sm:border-r preview-hairline"
          )}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between px-2">
              <span className="text-xs font-semibold uppercase tracking-wider preview-muted-text">
                Menu
              </span>
              <Bell className="h-3.5 w-3.5 preview-muted-text" aria-hidden="true" />
            </div>

            <nav className="flex sm:flex-col gap-1 overflow-x-auto" aria-label="Navigasi pratinjau">
              {PREVIEW_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-left whitespace-nowrap cursor-pointer transition-all min-h-9",
                      isModern && "rounded-full",
                      isGlass && "rounded-xl",
                      isClay && "rounded-xl",
                      isNormal && "rounded-sm",
                      (isClean || isMaximal || isCustom) && "rounded-lg",
                      active
                        ? isClean
                          ? "preview-clean-card font-semibold"
                          : isGlass
                          ? "preview-glass-pill font-semibold preview-accent-text"
                          : "preview-accent-bg shadow-xs"
                        : "preview-muted-text hover:opacity-90"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div
            className={cn(
              "hidden sm:block p-2.5 space-y-1",
              isClean
                ? "preview-clean-card rounded-xl border-0"
                : isGlass
                ? "preview-glass-pill rounded-xl"
                : "rounded-lg border preview-hairline"
            )}
          >
            <p className="text-xs font-medium">Palet Aktif</p>
            <div className="flex items-center gap-1.5 text-xs preview-muted-text">
              <span className="inline-block h-2.5 w-2.5 rounded-sm preview-color-swatch preview-swatch-dominant border preview-hairline" />
              <span>Dom</span>
              <span className="inline-block h-2.5 w-2.5 rounded-sm preview-color-swatch preview-swatch-secondary border preview-hairline ml-1" />
              <span>Sek</span>
              <span className="inline-block h-2.5 w-2.5 rounded-sm preview-color-swatch preview-swatch-accent ml-1" />
              <span>Aks</span>
            </div>
          </div>
        </aside>

        {/* Main Interactive Content */}
        <div
          className={cn(
            "sm:col-span-8 p-4 flex flex-col gap-4",
            isGlass && "preview-glass-panel rounded-2xl",
            compactDensity && "gap-2.5 p-3"
          )}
        >
          {activeTab === "overview" && (
            <>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-semibold">{previewTitle}</p>
                    {isModern && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full preview-accent-soft border text-xs">
                        Live Trend
                      </span>
                    )}
                  </div>
                  <p className="text-xs preview-muted-text">
                    Klik tab, switch periode, atau simulasi tombol untuk merasakan interaksinya.
                  </p>
                </div>
                <div
                  className={cn(
                    "inline-flex p-0.5 text-xs",
                    isClean
                      ? "preview-clean-row rounded-lg"
                      : isGlass
                      ? "preview-glass-pill rounded-full"
                      : isModern
                      ? "rounded-full border preview-hairline"
                      : "rounded-sm border preview-hairline"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setPeriod("weekly")}
                    className={cn(
                      "px-2 py-1 cursor-pointer transition-colors",
                      isModern || isGlass ? "rounded-full" : "rounded",
                      period === "weekly" ? "preview-accent-bg font-medium" : "preview-muted-text"
                    )}
                  >
                    Mingguan
                  </button>
                  <button
                    type="button"
                    onClick={() => setPeriod("monthly")}
                    className={cn(
                      "px-2 py-1 cursor-pointer transition-colors",
                      isModern || isGlass ? "rounded-full" : "rounded",
                      period === "monthly" ? "preview-accent-bg font-medium" : "preview-muted-text"
                    )}
                  >
                    Bulanan
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className={surfaceCardClass}>
                  <p className="text-xs preview-muted-text">Pengguna Aktif</p>
                  <p className="text-lg font-semibold mt-0.5 tabular-nums">
                    {period === "weekly" ? `${128 + actionCount}` : `${540 + actionCount}`}
                  </p>
                  {isModern ? (
                    <div className="mt-2 h-1.5 w-full rounded-full overflow-hidden preview-clean-row">
                      <div className="h-full w-4/5 preview-accent-bg rounded-full" />
                    </div>
                  ) : (
                    <span className="text-xs preview-accent-text">+14% periode ini</span>
                  )}
                </div>
                <div className={surfaceCardClass}>
                  <p className="text-xs preview-muted-text">Fitur Terdaftar</p>
                  <p className="text-lg font-semibold mt-0.5 tabular-nums">{displayedFeatures.length}</p>
                  {isModern ? (
                    <div className="mt-2 h-1.5 w-full rounded-full overflow-hidden preview-clean-row">
                      <div className="h-full w-3/5 preview-accent-bg rounded-full" />
                    </div>
                  ) : (
                    <span className="text-xs preview-muted-text">Siap diprioritaskan</span>
                  )}
                </div>
                <div className={cn(surfaceCardClass, "col-span-2 sm:col-span-1")}>
                  <p className="text-xs preview-muted-text">Simulasi Klik</p>
                  <p className="text-lg font-semibold mt-0.5 tabular-nums">{actionCount}</p>
                  {isModern ? (
                    <div className="mt-2 h-1.5 w-full rounded-full overflow-hidden preview-clean-row">
                      <div className="h-full w-2/3 preview-accent-bg rounded-full" />
                    </div>
                  ) : (
                    <span className="text-xs preview-accent-text">Respons langsung</span>
                  )}
                </div>
              </div>

              <div className={surfaceCardClass}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold">Modul &amp; Fitur Project</span>
                  <span className="text-xs preview-muted-text tabular-nums">
                    {displayedFeatures.length} item
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {displayedFeatures.slice(0, 4).map((item) => {
                    const checked = Boolean(completedPreviewIds[item.id]);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => toggleFeatureDone(item.id)}
                          className={listRowClass}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <CheckCircle2
                              className={cn(
                                "h-3.5 w-3.5 shrink-0",
                                checked ? "preview-accent-text" : "preview-muted-text"
                              )}
                              aria-hidden="true"
                            />
                            <span className={cn("truncate", checked && "line-through opacity-70")}>
                              {item.title}
                            </span>
                          </span>
                          <span
                            className={cn(
                              "text-xs px-1.5 py-0.5 shrink-0",
                              isClean
                                ? "preview-clean-card rounded-full"
                                : isGlass
                                ? "preview-glass-pill rounded-full preview-accent-text"
                                : isModern
                                ? "rounded-full border preview-accent-soft"
                                : "rounded border preview-accent-soft"
                            )}
                          >
                            {KIND_LABELS[item.kind ?? "feature"]}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </>
          )}

          {activeTab === "analytics" && (
            <div className="space-y-3">
              <div className={surfaceCardClass}>
                <p className="text-xs font-semibold mb-1">Progres Kinerja Sistem</p>
                <p className="text-xs preview-muted-text mb-3">
                  Visualisasi kepadatan komponen mengikuti gaya {styleName}.
                </p>
                <div className="space-y-2.5">
                  {[
                    { label: "Kecepatan Muat Halaman", pct: "w-11/12" },
                    { label: "Konversi Alur Utama", pct: "w-4/5" },
                    { label: "Kesiapan Fitur", pct: "w-3/5" },
                  ].map((bar) => (
                    <div key={bar.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span>{bar.label}</span>
                        <span className="preview-accent-text font-medium">Aktif</span>
                      </div>
                      <div className="h-2 w-full rounded-full border preview-hairline overflow-hidden">
                        <div className={cn("h-full preview-accent-bg", bar.pct)} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "features" && (
            <div className={surfaceCardClass}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold">Semua Fitur Terpilih</p>
                <span className="text-xs preview-muted-text">Klik untuk tandai uji coba</span>
              </div>
              <div className="space-y-2">
                {displayedFeatures.map((item, idx) => {
                  const checked = Boolean(completedPreviewIds[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleFeatureDone(item.id)}
                      className={cn(listRowClass, "flex-col items-stretch space-y-1")}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium">
                          {idx + 1}. {item.title}
                        </span>
                        <span className="text-xs px-1.5 py-0.5 rounded preview-accent-soft">
                          {checked ? "Selesai Uji" : KIND_LABELS[item.kind ?? "feature"]}
                        </span>
                      </div>
                      {item.description ? (
                        <p className="text-xs preview-muted-text">{item.description}</p>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "settings" && (
            <div className={surfaceCardClass}>
              <div className="flex items-center gap-2 mb-3">
                <SlidersHorizontal className="h-3.5 w-3.5 preview-accent-text" aria-hidden="true" />
                <p className="text-xs font-semibold">Preferensi Antarmuka</p>
              </div>
              <div className="space-y-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => setCompactDensity((v) => !v)}
                  className={listRowClass}
                >
                  <span>Kerapatan Layout Rapat</span>
                  <span className="px-2 py-0.5 rounded preview-accent-bg text-xs">
                    {compactDensity ? "Aktif" : "Standar"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setLiveNotif((v) => !v)}
                  className={listRowClass}
                >
                  <span>Notifikasi Real-Time</span>
                  <span className="px-2 py-0.5 rounded preview-accent-bg text-xs">
                    {liveNotif ? "Aktif" : "Nonaktif"}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Custom Style Frosted Blur Overlay */}
        {isCustom && (
          <div className="absolute inset-0 z-10 flex items-center justify-center p-6 backdrop-blur-md bg-surface/75">
            <div className="max-w-md w-full rounded-xl border border-border bg-surface/95 p-5 shadow-lg space-y-2.5 text-center">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-raised border border-border text-xs font-medium text-text">
                <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Gaya UI Kustom</span>
              </div>
              <h3 className="text-sm font-semibold text-text">
                Desain Fleksibel Sesuai Arahan Anda
              </h3>
              <p className="text-xs text-text-muted leading-relaxed">
                {uiStyleNote.trim().length > 0
                  ? uiStyleNote
                  : "Tulis referensi tampilan, moodboard, atau gaya visual pilihan Anda di sebelah kiri - tim FDE akan menyesuaikan antarmuka dengan palet 3 warna pilihan Anda."}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

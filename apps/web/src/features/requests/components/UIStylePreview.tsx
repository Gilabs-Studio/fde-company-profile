import * as React from "react";
import {
  Bell,
  CheckCircle2,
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

  const isClean = uiStyle === "clean";
  const isMaximal = uiStyle === "maximal";
  const isGlass = uiStyle === "glassmorphic";
  const isClay = uiStyle === "clay";
  const isCustom = uiStyle === "custom";

  const surfaceCardClass = cn(
    "p-3.5 transition-all",
    isGlass && "preview-glass-panel border rounded-xl",
    isClay && "preview-clay-card border-0",
    !isGlass && !isClay && "preview-secondary-surface",
    isClean && "border-0 rounded-lg",
    !isGlass && !isClay && !isClean && "border preview-hairline",
    isMaximal && "rounded-2xl shadow-md",
    uiStyle === "normal" && "rounded",
    uiStyle === "modern" && "rounded-xl shadow-xs",
    uiStyle === "custom" && "rounded-xl border preview-hairline"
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
        isGlass && "preview-glass-backdrop",
        isClean && "rounded-xl",
        !isClean && "border preview-hairline",
        isMaximal && "rounded-2xl shadow-xl",
        uiStyle === "normal" && "rounded-sm",
        uiStyle === "modern" && "rounded-xl shadow-sm",
        isGlass && "rounded-2xl shadow-lg",
        isClay && "rounded-2xl shadow-md",
        isCustom && "rounded-xl"
      )}
    >
      {/* Top Preview Window Chrome */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs",
          !isClean && "border-b preview-hairline",
          isGlass && "preview-glass-panel"
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full preview-color-swatch preview-swatch-dominant border preview-hairline" />
            <span className="h-2.5 w-2.5 rounded-full preview-color-swatch preview-swatch-secondary border preview-hairline" />
            <span className="h-2.5 w-2.5 rounded-full preview-color-swatch preview-swatch-accent" />
          </div>
          <span className="font-semibold truncate">{previewTitle}</span>
          <span className="text-xs preview-muted-text px-2 py-0.5 border preview-hairline rounded">
            {styleName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActionCount((c) => c + 1)}
            className={cn(
              "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-transform active:scale-95 preview-accent-bg",
              isClay ? "preview-clay-btn" : "rounded-md"
            )}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Aksi ({actionCount})</span>
          </button>
        </div>
      </div>

      {/* Interactive Workspace Canvas */}
      <div className={cn("relative flex-1 grid grid-cols-1 sm:grid-cols-12", isCustom && "select-none")}>
        {/* Mini Preview Sidebar */}
        <aside
          className={cn(
            "sm:col-span-4 p-3 flex flex-col justify-between gap-4",
            !isClean && "border-b sm:border-b-0 sm:border-r preview-hairline",
            isGlass ? "preview-glass-panel" : "preview-secondary-surface"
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
                      isClay ? "rounded-xl" : "rounded-md",
                      active
                        ? "preview-accent-bg shadow-xs"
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

          <div className="hidden sm:block rounded-lg border preview-hairline p-2.5 space-y-1">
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
        <div className={cn("sm:col-span-8 p-4 flex flex-col gap-4", compactDensity && "gap-2.5 p-3")}>
          {activeTab === "overview" && (
            <>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold">{previewTitle}</p>
                  <p className="text-xs preview-muted-text">
                    Klik tab, switch periode, atau simulasi tombol untuk merasakan interaksinya.
                  </p>
                </div>
                <div className="inline-flex rounded-md border preview-hairline p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setPeriod("weekly")}
                    className={cn(
                      "px-2 py-1 rounded cursor-pointer transition-colors",
                      period === "weekly" ? "preview-accent-bg font-medium" : "preview-muted-text"
                    )}
                  >
                    Mingguan
                  </button>
                  <button
                    type="button"
                    onClick={() => setPeriod("monthly")}
                    className={cn(
                      "px-2 py-1 rounded cursor-pointer transition-colors",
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
                  <p className="text-lg font-semibold mt-0.5">
                    {period === "weekly" ? `${128 + actionCount}` : `${540 + actionCount}`}
                  </p>
                  <span className="text-xs preview-accent-text">+14% periode ini</span>
                </div>
                <div className={surfaceCardClass}>
                  <p className="text-xs preview-muted-text">Fitur Terdaftar</p>
                  <p className="text-lg font-semibold mt-0.5">{displayedFeatures.length}</p>
                  <span className="text-xs preview-muted-text">Siap diprioritaskan</span>
                </div>
                <div className={cn(surfaceCardClass, "col-span-2 sm:col-span-1")}>
                  <p className="text-xs preview-muted-text">Simulasi Klik</p>
                  <p className="text-lg font-semibold mt-0.5">{actionCount}</p>
                  <span className="text-xs preview-accent-text">Respons langsung</span>
                </div>
              </div>

              <div className={surfaceCardClass}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold">Modul & Fitur Project</span>
                  <span className="text-xs preview-muted-text">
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
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border preview-hairline text-left text-xs cursor-pointer hover:opacity-90"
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
                          <span className="text-xs px-1.5 py-0.5 rounded border preview-accent-soft shrink-0">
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
                      className="w-full text-left p-2.5 rounded-lg border preview-hairline cursor-pointer space-y-1 hover:opacity-90"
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
                  className="w-full flex items-center justify-between p-2.5 rounded-lg border preview-hairline cursor-pointer"
                >
                  <span>Kerapatan Layout Rapat</span>
                  <span className="px-2 py-0.5 rounded preview-accent-bg text-xs">
                    {compactDensity ? "Aktif" : "Standar"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setLiveNotif((v) => !v)}
                  className="w-full flex items-center justify-between p-2.5 rounded-lg border preview-hairline cursor-pointer"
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
                  : "Tulis referensi tampilan, moodboard, atau gaya visual pilihan Anda di sebelah kiri — tim FDE akan menyesuaikan antarmuka dengan palet 3 warna pilihan Anda."}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

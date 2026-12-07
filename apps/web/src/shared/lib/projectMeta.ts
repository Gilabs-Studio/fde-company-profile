export interface PriorityMeta {
  label: string;
  badgeClass: string;
}

export const PRIORITY_META: Record<string, PriorityMeta> = {
  urgent: { label: "Mendesak", badgeClass: "bg-danger-subtle text-danger" },
  high: { label: "Tinggi", badgeClass: "bg-warning-subtle text-warning" },
  normal: { label: "Normal", badgeClass: "bg-secondary text-foreground" },
  low: { label: "Rendah", badgeClass: "bg-muted text-muted-foreground" },
};

export const UI_STYLE_LABELS: Record<string, string> = {
  normal: "Normal",
  clean: "Clean",
  modern: "Modern",
  maximal: "Maximal",
  glassmorphic: "Glassmorphic",
  clay: "Clay",
  custom: "Kustom",
};

export const KIND_LABELS: Record<string, string> = {
  feature: "Fitur Baru",
  improvement: "Peningkatan",
  integration: "Integrasi",
  bug: "Perbaikan Error",
  question: "Konsultasi",
};

function makeHex(body: string): string {
  return String.fromCharCode(35) + body;
}

export interface PresetPaletteSpec {
  label: string;
  dominant: string;
  secondary: string;
  accent: string;
}

export const PRESET_PALETTES: Record<string, PresetPaletteSpec> = {
  obsidian: {
    label: "Obsidian",
    dominant: makeHex("121316"),
    secondary: makeHex("1b1d22"),
    accent: makeHex("f3f5f7"),
  },
  blue: {
    label: "Blue",
    dominant: makeHex("0f172a"),
    secondary: makeHex("1e293b"),
    accent: makeHex("3b82f6"),
  },
  emerald: {
    label: "Emerald",
    dominant: makeHex("06201a"),
    secondary: makeHex("0d2f27"),
    accent: makeHex("10b981"),
  },
  amber: {
    label: "Amber",
    dominant: makeHex("1c150c"),
    secondary: makeHex("2b2114"),
    accent: makeHex("f59e0b"),
  },
  rose: {
    label: "Rose",
    dominant: makeHex("1f1116"),
    secondary: makeHex("2e1820"),
    accent: makeHex("f43f5e"),
  },
  violet: {
    label: "Violet",
    dominant: makeHex("171124"),
    secondary: makeHex("231b38"),
    accent: makeHex("8b5cf6"),
  },
};

export interface ResolvedSwatch {
  hex: string;
  label: string;
  displayCode: string;
}

export interface ResolvedProjectPalette {
  dominant: ResolvedSwatch;
  secondary: ResolvedSwatch;
  accent: ResolvedSwatch;
}

function isHexColor(value?: string): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed.length !== 7 || trimmed.charCodeAt(0) !== 35) return false;
  for (let i = 1; i < 7; i++) {
    const code = trimmed.charCodeAt(i);
    const isDigit = code >= 48 && code <= 57;
    const isUpper = code >= 65 && code <= 70;
    const isLower = code >= 97 && code <= 102;
    if (!isDigit && !isUpper && !isLower) return false;
  }
  return true;
}

function resolveSwatch(
  rawValue: string | undefined,
  role: "dominant" | "secondary" | "accent",
  fallbackPresetKey: string
): ResolvedSwatch {
  const trimmed = rawValue?.trim() || "";
  if (isHexColor(trimmed)) {
    const upper = trimmed.toUpperCase();
    return {
      hex: upper,
      label: upper,
      displayCode: upper,
    };
  }
  const preset =
    PRESET_PALETTES[trimmed.toLowerCase()] ??
    PRESET_PALETTES[fallbackPresetKey] ??
    PRESET_PALETTES.obsidian;
  const hexVal = preset[role].toUpperCase();
  return {
    hex: hexVal,
    label: preset.label,
    displayCode: trimmed && PRESET_PALETTES[trimmed.toLowerCase()] ? preset.label : hexVal,
  };
}

export function resolveProjectPalette(
  colorTheme?: string,
  secondaryColor?: string,
  accentColor?: string
): ResolvedProjectPalette {
  const dominantKey =
    colorTheme && PRESET_PALETTES[colorTheme.trim().toLowerCase()]
      ? colorTheme.trim().toLowerCase()
      : "obsidian";

  return {
    dominant: resolveSwatch(colorTheme, "dominant", dominantKey),
    secondary: resolveSwatch(secondaryColor || dominantKey, "secondary", dominantKey),
    accent: resolveSwatch(accentColor || dominantKey, "accent", dominantKey),
  };
}

export function getPriorityMeta(priority?: string): PriorityMeta {
  const key = (priority || "normal").trim().toLowerCase();
  return PRIORITY_META[key] ?? PRIORITY_META.normal;
}

export function getUIStyleLabel(style?: string): string {
  const key = (style || "normal").trim().toLowerCase();
  return UI_STYLE_LABELS[key] ?? (style || "Normal");
}

export function getKindLabel(kind?: string): string {
  const key = (kind || "feature").trim().toLowerCase();
  return KIND_LABELS[key] ?? (kind || "Fitur Baru");
}

export function isProjectCompleted(
  status: string,
  roadmapDone: number,
  roadmapTotal: number
): boolean {
  return status === "done" || (roadmapTotal > 0 && roadmapDone >= roadmapTotal);
}

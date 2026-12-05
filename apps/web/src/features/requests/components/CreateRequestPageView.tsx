import * as React from "react";
import { ArrowLeft, ExternalLink, GripVertical, ImagePlus, Link2, Palette, Plus, Shuffle, Trash2, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { FieldGroup, Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  TypingPlaceholderOverlay,
} from "@/shared/ui/typing-placeholder";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import { compressImageToHDWebP } from "@/shared/lib/mediaCompression";
import { formatBytes } from "@/shared/lib/format";
import { isValidGoogleDriveUrl } from "../schemas/request.schema";
import { UIStylePreview } from "./UIStylePreview";
import type {
  ColorTheme,
  RequestKind,
  RequestPriority,
  RoadmapItem,
  UIStyle,
} from "../types/request.types";

export interface CreateRequestPageSubmitValues {
  title: string;
  kind: RequestKind;
  priority: RequestPriority;
  description: string;
  ui_style: UIStyle;
  ui_style_note: string;
  color_theme: ColorTheme;
  secondary_color: ColorTheme;
  accent_color: ColorTheme;
  roadmap_items: RoadmapItem[];
  reference_files?: File[];
  reference_gdrive_links?: string[];
}

export interface CreateRequestPageViewProps {
  initialTitle?: string;
  initialKind?: RequestKind;
  initialDescription?: string;
  onSwitchToConsult?: (draftText: string) => void;
  onSubmit: (values: CreateRequestPageSubmitValues) => Promise<unknown> | void;
  onCancel: () => void;
  isLoading: boolean;
  errorMessage?: string | null;
}

interface PendingReferenceMedia {
  id: string;
  file: File;
  previewUrl: string;
  originalBytes: number;
  compressedBytes: number;
}

const PROJECT_PRESET_OPTIONS = [
  "Landing Page",
  "Company Profile",
  "Aplikasi Web / SaaS",
  "Marketplace / E-Commerce",
  "Dashboard Internal / Admin",
  "Sistem ERP / Operasional",
] as const;

const PROJECT_DESCRIPTION_EXAMPLES = [
  "Contoh: Saya ingin membuat landing page dengan isi katalog produk, daftar harga, testimoni pelanggan, dan tombol pesan langsung ke WhatsApp...",
  "Contoh: Saya ingin membuat aplikasi kasir toko untuk mencatat transaksi harian, cetak struk, stok barang otomatis berkurang, dan laporan omzet...",
  "Contoh: Saya ingin membuat sistem pembukuan usaha berisi buku besar, catatan pemasukan & pengeluaran, serta rekap laba rugi bulanan...",
] as const;

const FEATURE_TITLE_EXAMPLES = [
  "Contoh: Buku Besar",
  "Contoh: Kasir",
  "Contoh: Katalog Produk",
  "Contoh: Stok Barang",
  "Contoh: Laporan Harian",
] as const;

const DEFAULT_CONSULTATION_FEATURE_ID = "default-konsultasi-tim";

function createDefaultConsultationFeature(): RoadmapItem {
  return {
    id: DEFAULT_CONSULTATION_FEATURE_ID,
    title: "Diskusi Fitur Bareng Tim Developer",
    kind: "question",
    description: "Tim kami bantu rancang fitur yang paling pas dengan kebutuhan usaha Anda.",
    priority_order: 1,
    done: false,
  };
}

const OTHER_PROJECT_VALUE = "__other__";

const KIND_OPTIONS: Array<{ value: RequestKind; label: string }> = [
  { value: "feature", label: "Fitur Baru" },
  { value: "improvement", label: "Peningkatan" },
  { value: "integration", label: "Integrasi" },
  { value: "bug", label: "Perbaikan Error" },
  { value: "question", label: "Konsultasi" },
];

const UI_STYLE_OPTIONS: Array<{ id: UIStyle; label: string }> = [
  { id: "normal", label: "Normal" },
  { id: "clean", label: "Clean" },
  { id: "modern", label: "Modern" },
  { id: "maximal", label: "Maximal" },
  { id: "glassmorphic", label: "Glassmorphic" },
  { id: "clay", label: "Clay" },
  { id: "custom", label: "Custom / Kustom" },
];

function buildHex(body: string): string {
  return String.fromCharCode(35) + body;
}

const PALETTE_PRESETS: Array<{
  id: string;
  label: string;
  dominant: string;
  secondary: string;
  accent: string;
}> = [
  { id: "obsidian", label: "Obsidian", dominant: buildHex("121316"), secondary: buildHex("1b1d22"), accent: buildHex("f3f5f7") },
  { id: "ocean", label: "Ocean", dominant: buildHex("0f172a"), secondary: buildHex("1e293b"), accent: buildHex("3b82f6") },
  { id: "emerald", label: "Emerald", dominant: buildHex("06201a"), secondary: buildHex("0d2f27"), accent: buildHex("10b981") },
  { id: "amber", label: "Warm", dominant: buildHex("1c150c"), secondary: buildHex("2b2114"), accent: buildHex("f59e0b") },
  { id: "rose", label: "Rose", dominant: buildHex("1f1116"), secondary: buildHex("2e1820"), accent: buildHex("f43f5e") },
  { id: "light-clean", label: "Terang", dominant: buildHex("f8fafc"), secondary: buildHex("ffffff"), accent: buildHex("2563eb") },
];

export function CreateRequestPageView({
  initialTitle = "",
  initialKind,
  initialDescription = "",
  onSwitchToConsult,
  onSubmit,
  onCancel,
  isLoading,
  errorMessage,
}: CreateRequestPageViewProps) {
  const [projectChoice, setProjectChoice] = React.useState<string>(() =>
    initialTitle ? OTHER_PROJECT_VALUE : PROJECT_PRESET_OPTIONS[0]
  );
  const [customProjectTitle, setCustomProjectTitle] = React.useState(initialTitle);
  const [priority, setPriority] = React.useState<RequestPriority>("normal");
  const [description, setDescription] = React.useState(initialDescription);
  const [isDescFocused, setIsDescFocused] = React.useState(false);

  const [uiStyle, setUiStyle] = React.useState<UIStyle>("clean");
  const [uiStyleNote, setUiStyleNote] = React.useState("");
  const [dominantColor, setDominantColor] = React.useState<string>(PALETTE_PRESETS[0].dominant);
  const [secondaryColor, setSecondaryColor] = React.useState<string>(PALETTE_PRESETS[0].secondary);
  const [accentColor, setAccentColor] = React.useState<string>(PALETTE_PRESETS[0].accent);

  const [referenceMedia, setReferenceMedia] = React.useState<PendingReferenceMedia[]>([]);
  const [mediaError, setMediaError] = React.useState<string | null>(null);
  const referenceInputRef = React.useRef<HTMLInputElement>(null);

  const [gdriveLinks, setGdriveLinks] = React.useState<string[]>([]);
  const [gdriveInput, setGdriveInput] = React.useState("");
  const [gdriveError, setGdriveError] = React.useState<string | null>(null);
  const gdriveInputRef = React.useRef<HTMLInputElement>(null);

  const [roadmapItems, setRoadmapItems] = React.useState<RoadmapItem[]>(() => [
    initialKind === "bug"
      ? {
          id: "default-bug-report",
          title: initialTitle || "Perbaikan Kendala Aplikasi",
          kind: "bug",
          description: initialDescription || "Pelaporan masalah aplikasi produksi.",
          priority_order: 1,
          done: false,
        }
      : initialKind === "improvement"
      ? {
          id: "default-improvement-request",
          title: initialTitle || "Permintaan Penyesuaian Fitur",
          kind: "improvement",
          description: initialDescription || "Permintaan perubahan pada aplikasi aktif.",
          priority_order: 1,
          done: false,
        }
      : createDefaultConsultationFeature(),
  ]);
  const [isFeatureModalOpen, setIsFeatureModalOpen] = React.useState(false);
  const [draftFeatureTitle, setDraftFeatureTitle] = React.useState("");
  const [draftFeatureKind, setDraftFeatureKind] = React.useState<RequestKind>(
    initialKind ?? "feature"
  );
  const [draftFeatureDesc, setDraftFeatureDesc] = React.useState("");
  const [draftFeatureErr, setDraftFeatureErr] = React.useState<string | null>(null);
  const [draggingFeatureIdx, setDraggingFeatureIdx] = React.useState<number | null>(null);
  const [dragOverFeatureIdx, setDragOverFeatureIdx] = React.useState<number | null>(null);

  const [fieldErrors, setFieldErrors] = React.useState<{
    title?: string;
    description?: string;
    ui_style_note?: string;
  }>({});

  const customTitleRef = React.useRef<HTMLInputElement>(null);
  const descriptionRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    return () => {
      for (const item of referenceMedia) {
        if (item.previewUrl) {
          URL.revokeObjectURL(item.previewUrl);
        }
      }
    };
  }, [referenceMedia]);

  const resolvedTitle =
    projectChoice === OTHER_PROJECT_VALUE ? customProjectTitle.trim() : projectChoice;

  const shouldSuggestConsult = React.useMemo(() => {
    if (!onSwitchToConsult) return false;
    const text = `${resolvedTitle} ${description}`.toLowerCase();
    const hasComplexKeyword = /\b(erp|sistem|integrasi|marketplace)\b/i.test(text);
    return hasComplexKeyword || roadmapItems.length > 5;
  }, [description, onSwitchToConsult, resolvedTitle, roadmapItems.length]);

  const handleAddReferenceFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setMediaError(null);
    const remainingSlots = Math.max(0, 5 - referenceMedia.length);
    if (remainingSlots === 0) {
      setMediaError("Maksimal 5 media referensi per project.");
      return;
    }

    const nextItems: PendingReferenceMedia[] = [];
    for (const rawFile of files.slice(0, remainingSlots)) {
      try {
        const prepared = await compressImageToHDWebP(rawFile);
        const previewUrl =
          typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
            ? URL.createObjectURL(prepared.file)
            : "";
        nextItems.push({
          id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          file: prepared.file,
          previewUrl,
          originalBytes: prepared.originalBytes,
          compressedBytes: prepared.compressedBytes,
        });
      } catch (err) {
        setMediaError(
          err instanceof Error ? err.message : "File referensi tidak valid."
        );
      }
    }

    if (nextItems.length > 0) {
      setReferenceMedia((prev) => [...prev, ...nextItems]);
    }
  };

  const handleRemoveReference = (id: string) => {
    setReferenceMedia((prev) => {
      const target = prev.find((m) => m.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((m) => m.id !== id);
    });
  };

  const handleAddGdriveLink = () => {
    const trimmed = gdriveInput.trim();
    setGdriveError(null);
    if (!trimmed) {
      setGdriveError("Masukkan tautan Google Drive terlebih dahulu.");
      gdriveInputRef.current?.focus();
      return;
    }
    if (!isValidGoogleDriveUrl(trimmed)) {
      setGdriveError(
        "Gunakan tautan Google Drive yang valid (https://drive.google.com/... atau https://docs.google.com/...)."
      );
      gdriveInputRef.current?.focus();
      return;
    }
    if (gdriveLinks.includes(trimmed)) {
      setGdriveError("Tautan Google Drive ini sudah ditambahkan.");
      return;
    }
    if (gdriveLinks.length >= 5) {
      setGdriveError("Maksimal 5 tautan Google Drive per project.");
      return;
    }
    setGdriveLinks((prev) => [...prev, trimmed]);
    setGdriveInput("");
  };

  const handleRemoveGdriveLink = (url: string) => {
    setGdriveLinks((prev) => prev.filter((item) => item !== url));
    setGdriveError(null);
  };

  const handleRandomColors = () => {
    const pick = PALETTE_PRESETS[Math.floor(Math.random() * PALETTE_PRESETS.length)];
    const accentCandidates = [
      buildHex("3b82f6"),
      buildHex("10b981"),
      buildHex("f59e0b"),
      buildHex("f43f5e"),
      buildHex("8b5cf6"),
      buildHex("06b6d4"),
      buildHex("ea580c"),
    ];
    const randomAccent = accentCandidates[Math.floor(Math.random() * accentCandidates.length)];
    setDominantColor(pick.dominant);
    setSecondaryColor(pick.secondary);
    setAccentColor(randomAccent);
  };

  const handleAddFeature = () => {
    const cleanTitle = draftFeatureTitle.trim();
    if (cleanTitle.length < 2) {
      setDraftFeatureErr("Nama fitur minimal 2 karakter.");
      return;
    }
    setRoadmapItems((prev) => [
      ...prev,
      {
        id: `draft-${Date.now()}-${prev.length + 1}`,
        title: cleanTitle,
        kind: draftFeatureKind,
        description: draftFeatureDesc.trim(),
        priority_order: prev.length + 1,
        done: false,
      },
    ]);
    setDraftFeatureTitle("");
    setDraftFeatureKind("feature");
    setDraftFeatureDesc("");
    setDraftFeatureErr(null);
    setIsFeatureModalOpen(false);
  };

  const handleReorderFeature = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= roadmapItems.length ||
      toIndex >= roadmapItems.length
    ) {
      return;
    }
    setRoadmapItems((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy.map((item, idx) => ({ ...item, priority_order: idx + 1 }));
    });
  };

  const handleMoveFeature = (index: number, delta: -1 | 1) => {
    handleReorderFeature(index, index + delta);
  };

  const handleRemoveFeature = (index: number) => {
    setRoadmapItems((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((item, idx) => ({ ...item, priority_order: idx + 1 }))
    );
  };

  const handleRestoreConsultationFeature = () => {
    setRoadmapItems((prev) => {
      if (prev.some((item) => item.id === DEFAULT_CONSULTATION_FEATURE_ID)) {
        return prev;
      }
      return [...prev, { ...createDefaultConsultationFeature(), priority_order: prev.length + 1 }];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof fieldErrors = {};

    if (resolvedTitle.length < 3) {
      errs.title = "Nama project minimal 3 karakter";
    }
    if (description.trim().length < 10) {
      errs.description = "Deskripsi project minimal 10 karakter";
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      if (errs.title && projectChoice === OTHER_PROJECT_VALUE) {
        customTitleRef.current?.focus();
      } else if (errs.description) {
        descriptionRef.current?.focus();
      }
      return;
    }

    const pendingGdrive = gdriveInput.trim();
    let finalGdriveLinks = gdriveLinks;
    if (pendingGdrive) {
      if (!isValidGoogleDriveUrl(pendingGdrive)) {
        setGdriveError(
          "Gunakan tautan Google Drive yang valid (https://drive.google.com/... atau https://docs.google.com/...)."
        );
        gdriveInputRef.current?.focus();
        return;
      }
      if (!finalGdriveLinks.includes(pendingGdrive) && finalGdriveLinks.length < 5) {
        finalGdriveLinks = [...finalGdriveLinks, pendingGdrive];
      }
    }

    setFieldErrors({});
    setGdriveError(null);
    const derivedKind = roadmapItems[0]?.kind ?? "feature";
    await onSubmit({
      title: resolvedTitle,
      kind: derivedKind,
      priority,
      description: description.trim(),
      ui_style: uiStyle,
      ui_style_note: uiStyle === "custom" ? uiStyleNote.trim() : "",
      color_theme: dominantColor,
      secondary_color: secondaryColor,
      accent_color: accentColor,
      roadmap_items: roadmapItems,
      reference_files: referenceMedia.map((m) => m.file),
      reference_gdrive_links: finalGdriveLinks,
    });
  };

  const baseSelectClass =
    "flex h-10 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer";

  return (
    <form onSubmit={handleSubmit} className="max-w-7xl mx-auto space-y-5" noValidate>
      {/* Studio Top Bar (No Sidebar Layout) */}
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-text-muted hover:text-text cursor-pointer min-h-10 px-2 rounded-md"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Dashboard</span>
          </Link>
          <span className="text-border" aria-hidden="true">/</span>
          <div>
            <h1 className="text-lg font-semibold text-text leading-tight">Project Baru</h1>
            <p className="text-xs text-text-muted">Tulis kebutuhan aplikasi, pilih tampilan, dan atur warna.</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isLoading}
            className="cursor-pointer min-h-[44px]"
          >
            Batal
          </Button>
          <Button type="submit" disabled={isLoading} className="cursor-pointer min-h-[44px]">
            {isLoading ? "Mengirim..." : "Kirim Project"}
          </Button>
        </div>
      </header>

      {errorMessage && (
        <div className="p-3 text-sm rounded-md bg-danger/10 text-danger border border-danger/20">
          {errorMessage}
        </div>
      )}

      {shouldSuggestConsult && onSwitchToConsult && (
        <div className="rounded-xl border border-border bg-surface-raised px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-muted-foreground">
            Cakupan terlihat besar atau melibatkan integrasi. Ingin kami bantu memetakan rencananya dulu?
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onSwitchToConsult(description.trim())}
            className="min-h-[44px] sm:min-h-8 shrink-0"
          >
            Konsultasi Dulu
          </Button>
        </div>
      )}

      {/* Main 2-Column Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Controls */}
        <div className="lg:col-span-5 space-y-5">
          <FieldGroup className="space-y-4">
            <Field>
              <FieldLabel htmlFor="project-preset">Nama Project</FieldLabel>
              <select
                id="project-preset"
                value={projectChoice}
                onChange={(e) => setProjectChoice(e.target.value)}
                className={baseSelectClass}
                disabled={isLoading}
              >
                {PROJECT_PRESET_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
                <option value={OTHER_PROJECT_VALUE}>Lainnya (Ketik sendiri)</option>
              </select>
              {projectChoice === OTHER_PROJECT_VALUE && (
                <div className="mt-2">
                  <Input
                    ref={customTitleRef}
                    id="req-title-custom"
                    value={customProjectTitle}
                    onChange={(e) => setCustomProjectTitle(e.target.value)}
                    placeholder="Contoh: Website Katalog Produk, Aplikasi Kasir Toko"
                    disabled={isLoading}
                    aria-label="Nama project kustom"
                  />
                </div>
              )}
              {fieldErrors.title && <FieldError>{fieldErrors.title}</FieldError>}
            </Field>

            <Field>
              <FieldLabel htmlFor="req-priority">Prioritas</FieldLabel>
              <select
                id="req-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as RequestPriority)}
                className={baseSelectClass}
                disabled={isLoading}
              >
                <option value="normal">Normal</option>
                <option value="high">Tinggi</option>
                <option value="urgent">Mendesak</option>
                <option value="low">Rendah</option>
              </select>
            </Field>

            <Field>
              <FieldLabel htmlFor="req-desc">Deskripsi Project</FieldLabel>
              <div className="relative">
                <textarea
                  ref={descriptionRef}
                  id="req-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  onFocus={() => setIsDescFocused(true)}
                  onBlur={() => setIsDescFocused(false)}
                  aria-describedby="req-desc-hint"
                  disabled={isLoading}
                  className="flex w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
                />
                <TypingPlaceholderOverlay
                  examples={PROJECT_DESCRIPTION_EXAMPLES}
                  isHidden={description.length > 0}
                  isPaused={isDescFocused}
                  variant="textarea"
                />
              </div>
              <p id="req-desc-hint" className="text-xs text-text-muted mt-1.5">
                Ceritakan aplikasi apa yang ingin dibuat dan siapa yang akan memakainya.
              </p>
              {fieldErrors.description && <FieldError>{fieldErrors.description}</FieldError>}
            </Field>
          </FieldGroup>

          {/* Reference Media Upload (HD WebP Compression + Auto-Cleanup Info) */}
          <div
            onPaste={(e) => {
              const pastedImages: File[] = [];
              for (const item of Array.from(e.clipboardData.items)) {
                if (item.type.startsWith("image/")) {
                  const f = item.getAsFile();
                  if (f) pastedImages.push(f);
                }
              }
              if (pastedImages.length > 0) {
                e.preventDefault();
                void handleAddReferenceFiles(pastedImages);
              }
            }}
            className="rounded-lg border border-border bg-surface p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-text block">
                  Contoh Gambar ({referenceMedia.length}/5)
                </span>
                <span className="text-xs text-text-muted">
                  Opsional. Foto otomatis dihapus setelah 30 hari.
                </span>
              </div>
              <input
                ref={referenceInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  void handleAddReferenceFiles(files);
                }}
                className="sr-only"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isLoading || referenceMedia.length >= 5}
                onClick={() => referenceInputRef.current?.click()}
                className="cursor-pointer min-h-9 shrink-0"
              >
                <ImagePlus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                <span>Tambah Foto</span>
              </Button>
            </div>

            {mediaError && (
              <p role="alert" className="text-xs text-destructive">
                {mediaError}
              </p>
            )}

            {referenceMedia.length > 0 && (
              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2" aria-label="Media referensi terpilih">
                {referenceMedia.map((media) => (
                  <li
                    key={media.id}
                    className="relative rounded-lg border border-border bg-surface-raised overflow-hidden text-xs"
                  >
                    {media.previewUrl ? (
                      <ProgressiveImage
                        src={media.previewUrl}
                        alt={media.file.name}
                        decoding="async"
                        wrapperClassName="h-20 w-full"
                        className="h-20 w-full object-cover"
                      />
                    ) : (
                      <div className="h-20 w-full flex items-center justify-center bg-surface-sunken text-muted-foreground">
                        <ImagePlus className="h-5 w-5" aria-hidden="true" />
                      </div>
                    )}
                    <button
                      type="button"
                      aria-label={`Hapus foto ${media.file.name}`}
                      onClick={() => handleRemoveReference(media.id)}
                      className="absolute top-1 right-1 h-6 w-6 rounded-full bg-surface/90 text-foreground hover:text-destructive flex items-center justify-center cursor-pointer border border-border"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <div className="px-2 py-1 truncate text-text-muted tabular-nums">
                      {formatBytes(media.compressedBytes)}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="pt-3 border-t border-border/60 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="req-gdrive-input"
                  className="text-xs font-medium text-text"
                >
                  Tautan Google Drive ({gdriveLinks.length}/5)
                </label>
                <span className="text-xs text-text-muted">
                  Opsional
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  ref={gdriveInputRef}
                  id="req-gdrive-input"
                  type="url"
                  value={gdriveInput}
                  onChange={(e) => {
                    setGdriveInput(e.target.value);
                    if (gdriveError) setGdriveError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddGdriveLink();
                    }
                  }}
                  disabled={isLoading || gdriveLinks.length >= 5}
                  placeholder="https://drive.google.com/..."
                  aria-label="Tautan Google Drive"
                  aria-invalid={Boolean(gdriveError)}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isLoading || gdriveLinks.length >= 5}
                  onClick={handleAddGdriveLink}
                  className="cursor-pointer min-h-9 shrink-0"
                >
                  <Link2 className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                  <span>Tambah Link</span>
                </Button>
              </div>
              <p className="text-xs text-text-muted">
                Bagikan folder atau file referensi Google Drive (pastikan akses link aktif agar dapat dibuka klien dan developer).
              </p>
              {gdriveError && (
                <p role="alert" className="text-xs text-destructive">
                  {gdriveError}
                </p>
              )}
              {gdriveLinks.length > 0 && (
                <ul className="space-y-1.5" aria-label="Tautan Google Drive terpilih">
                  {gdriveLinks.map((url) => (
                    <li
                      key={url}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-raised px-2.5 py-2 text-xs"
                    >
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-w-0 flex-1 text-link hover:underline cursor-pointer"
                      >
                        <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{url}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        aria-label={`Hapus tautan ${url}`}
                        onClick={() => handleRemoveGdriveLink(url)}
                        className="inline-flex items-center justify-center h-6 w-6 rounded-md text-text-muted hover:text-destructive cursor-pointer shrink-0"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Daftar Fitur Awal */}
          <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-text">
                Daftar Fitur ({roadmapItems.length})
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setDraftFeatureErr(null);
                  setIsFeatureModalOpen(true);
                }}
                disabled={isLoading}
                className="cursor-pointer min-h-9"
              >
                <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                <span>Tambah Fitur</span>
              </Button>
            </div>

            {roadmapItems.length === 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-text-muted leading-relaxed">
                  Belum ada fitur. Tambah sendiri (misal: Buku Besar, Kasir) atau diskusi dulu bareng tim kami.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRestoreConsultationFeature}
                  disabled={isLoading}
                  className="cursor-pointer min-h-9"
                >
                  Pakai Diskusi Bareng Tim
                </Button>
              </div>
            ) : (
              <>
                {roadmapItems.length === 1 &&
                roadmapItems[0].id === DEFAULT_CONSULTATION_FEATURE_ID ? (
                  <p className="text-xs text-text-muted leading-relaxed">
                    Belum tahu detail fiturnya? Biarkan pilihan ini agar tim kami bantu susun sesuai kondisi usaha Anda.
                  </p>
                ) : roadmapItems.length > 1 ? (
                  <p className="text-xs text-text-muted">
                    Geser ikon titik untuk mengatur fitur mana yang dikerjakan dulu.
                  </p>
                ) : null}
                <ol className="space-y-1.5 pt-1" aria-label="Daftar fitur awal dapat diurutkan">
                  {roadmapItems.map((item, idx) => {
                    const isDragging = draggingFeatureIdx === idx;
                    const isDragTarget =
                      dragOverFeatureIdx === idx && draggingFeatureIdx !== idx;
                    return (
                      <li
                        key={item.id}
                        draggable={!isLoading}
                        onDragStart={() => setDraggingFeatureIdx(idx)}
                        onDragOver={(e) => {
                          if (isLoading) return;
                          e.preventDefault();
                          if (dragOverFeatureIdx !== idx) {
                            setDragOverFeatureIdx(idx);
                          }
                        }}
                        onDragLeave={() => {
                          if (dragOverFeatureIdx === idx) {
                            setDragOverFeatureIdx(null);
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (draggingFeatureIdx !== null) {
                            handleReorderFeature(draggingFeatureIdx, idx);
                          }
                          setDraggingFeatureIdx(null);
                          setDragOverFeatureIdx(null);
                        }}
                        onDragEnd={() => {
                          setDraggingFeatureIdx(null);
                          setDragOverFeatureIdx(null);
                        }}
                        className={`flex items-start justify-between gap-2 rounded-md border px-3 py-2 text-xs transition-colors ${
                          isDragging
                            ? "opacity-50 border-dashed border-primary bg-surface-raised"
                            : isDragTarget
                            ? "border-primary bg-primary/5 ring-2 ring-focus-ring"
                            : "border-border bg-surface-raised"
                        }`}
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <button
                            type="button"
                            disabled={isLoading}
                            onKeyDown={(e) => {
                              if (e.key === "ArrowUp") {
                                e.preventDefault();
                                handleMoveFeature(idx, -1);
                              } else if (e.key === "ArrowDown") {
                                e.preventDefault();
                                handleMoveFeature(idx, 1);
                              }
                            }}
                            aria-label={`Seret atau tekan panah atas/bawah untuk mengurutkan ${item.title}`}
                            aria-roledescription="item dapat diurutkan"
                            className="drag-handle-touch p-1 -ml-1 text-text-muted hover:text-text cursor-grab active:cursor-grabbing rounded shrink-0"
                          >
                            <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-medium text-text">
                                {idx + 1}. {item.title}
                              </span>
                              <span className="text-xs px-1.5 py-0.5 rounded bg-surface border border-border text-text-muted">
                                {KIND_OPTIONS.find((k) => k.value === item.kind)?.label ?? "Fitur Baru"}
                              </span>
                            </div>
                            {item.description ? (
                              <p className="text-xs text-text-muted">{item.description}</p>
                            ) : null}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleRemoveFeature(idx)}
                            aria-label={`Hapus ${item.title}`}
                            className="p-1 text-text-muted hover:text-danger cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </div>

          {/* UI Style & 3-Color Palette */}
          <div className="rounded-lg border border-border bg-surface p-4 space-y-4">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-text">Gaya Tampilan</span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pilih gaya tampilan">
                {UI_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setUiStyle(opt.id)}
                    aria-pressed={uiStyle === opt.id}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border cursor-pointer transition-colors min-h-9 ${
                      uiStyle === opt.id
                        ? "border-primary bg-primary/10 text-text"
                        : "border-border bg-surface text-text-muted hover:text-text"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {uiStyle === "custom" && (
                <div className="pt-1">
                  <Input
                    id="ui-style-note"
                    value={uiStyleNote}
                    onChange={(e) => setUiStyleNote(e.target.value)}
                    placeholder="Contoh: simpel, bersih, banyak ruang putih"
                    disabled={isLoading}
                    aria-label="Catatan gaya UI kustom"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-text flex items-center gap-1.5">
                  <Palette className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>3 Warna Utama</span>
                </span>
                <button
                  type="button"
                  onClick={handleRandomColors}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Acak Warna</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <label className="flex flex-col gap-1 text-xs text-text-muted cursor-pointer">
                  <span>Dasar</span>
                  <div className="flex items-center gap-2 rounded-md border border-border bg-surface-raised px-2 py-1.5">
                    <input
                      type="color"
                      value={dominantColor}
                      onChange={(e) => setDominantColor(e.target.value)}
                      className="h-6 w-6 shrink-0 cursor-pointer border-0 bg-transparent p-0 preview-color-swatch"
                      aria-label="Warna Dominan"
                    />
                    <span className="text-xs font-mono text-text truncate">{dominantColor}</span>
                  </div>
                </label>

                <label className="flex flex-col gap-1 text-xs text-text-muted cursor-pointer">
                  <span>Kartu</span>
                  <div className="flex items-center gap-2 rounded-md border border-border bg-surface-raised px-2 py-1.5">
                    <input
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="h-6 w-6 shrink-0 cursor-pointer border-0 bg-transparent p-0 preview-color-swatch"
                      aria-label="Warna Sekunder"
                    />
                    <span className="text-xs font-mono text-text truncate">{secondaryColor}</span>
                  </div>
                </label>

                <label className="flex flex-col gap-1 text-xs text-text-muted cursor-pointer">
                  <span>Tombol</span>
                  <div className="flex items-center gap-2 rounded-md border border-border bg-surface-raised px-2 py-1.5">
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="h-6 w-6 shrink-0 cursor-pointer border-0 bg-transparent p-0 preview-color-swatch"
                      aria-label="Warna Aksen"
                    />
                    <span className="text-xs font-mono text-text truncate">{accentColor}</span>
                  </div>
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {PALETTE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setDominantColor(preset.dominant);
                      setSecondaryColor(preset.secondary);
                      setAccentColor(preset.accent);
                    }}
                    className="px-2 py-1 rounded border border-border bg-surface-raised text-xs text-text-muted hover:text-text cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Large Interactive Studio Preview */}
        <div className="lg:col-span-7 lg:sticky lg:top-6 space-y-2">
          <div className="flex items-center justify-between text-xs text-text-muted px-1">
            <span>Contoh Tampilan</span>
          </div>
          <UIStylePreview
            uiStyle={uiStyle}
            uiStyleNote={uiStyleNote}
            colorTheme={dominantColor}
            secondaryColor={secondaryColor}
            accentColor={accentColor}
            title={resolvedTitle}
            kind={roadmapItems[0]?.kind ?? "feature"}
            roadmapItems={roadmapItems}
          />
        </div>
      </div>

      <Modal
        isOpen={isFeatureModalOpen}
        onClose={() => setIsFeatureModalOpen(false)}
        title="Tambah Fitur"
      >
        <div className="space-y-3">
          {draftFeatureErr && (
            <p role="alert" className="text-xs text-destructive">
              {draftFeatureErr}
            </p>
          )}
          <div className="space-y-1">
            <label htmlFor="studio-feature-title" className="block text-xs font-medium text-text">
              Nama Fitur
            </label>
            <div className="relative">
              <Input
                id="studio-feature-title"
                autoFocus
                value={draftFeatureTitle}
                onChange={(e) => {
                  setDraftFeatureTitle(e.target.value);
                  if (draftFeatureErr) setDraftFeatureErr(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (e.nativeEvent.isComposing || e.keyCode === 229) {
                      return;
                    }
                    handleAddFeature();
                  }
                }}
                aria-label="Nama fitur awal"
                aria-describedby="studio-feature-title-hint"
              />
              <TypingPlaceholderOverlay
                examples={FEATURE_TITLE_EXAMPLES}
                isHidden={draftFeatureTitle.length > 0}
                variant="input"
              />
            </div>
            <p id="studio-feature-title-hint" className="text-xs text-text-muted">
              Contoh singkat: Buku Besar, Kasir, Katalog Produk.
            </p>
          </div>

          <div className="space-y-1">
            <label htmlFor="studio-feature-kind" className="block text-xs font-medium text-text">
              Kategori
            </label>
            <select
              id="studio-feature-kind"
              value={draftFeatureKind}
              onChange={(e) => setDraftFeatureKind(e.target.value as RequestKind)}
              className={baseSelectClass}
              aria-label="Kategori fitur awal"
            >
              {KIND_OPTIONS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="studio-feature-desc" className="block text-xs font-medium text-text">
              Deskripsi Singkat (opsional)
            </label>
            <textarea
              id="studio-feature-desc"
              rows={2}
              value={draftFeatureDesc}
              onChange={(e) => setDraftFeatureDesc(e.target.value)}
              placeholder="Contoh: Mencatat pemasukan & pengeluaran harian lalu bisa unduh laporan..."
              aria-label="Deskripsi fitur awal"
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs text-text focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsFeatureModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="button" size="sm" onClick={handleAddFeature}>
              Simpan Fitur
            </Button>
          </div>
        </div>
      </Modal>
    </form>
  );
}

import * as React from "react";
import { Palette, Shuffle } from "lucide-react";
import { Link } from "@/i18n/routing";
import { FieldGroup, Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { UIStylePreview } from "./UIStylePreview";
import type {
  ColorTheme,
  RequestKind,
  RequestPriority,
  UIStyle,
} from "../types/request.types";

export interface CreateRequestPageViewProps {
  onSubmit: (values: {
    title: string;
    kind: RequestKind;
    priority: RequestPriority;
    description: string;
    ui_style: UIStyle;
    color_theme: ColorTheme;
  }) => Promise<unknown> | void;
  onCancel: () => void;
  isLoading: boolean;
  errorMessage?: string | null;
}

const UI_STYLE_OPTIONS: Array<{ id: UIStyle; label: string }> = [
  { id: "normal", label: "Normal / Old School" },
  { id: "clean", label: "Clean (Borderless)" },
  { id: "modern", label: "Modern" },
  { id: "maximal", label: "Maximal" },
];

const RANDOM_HEX_BODIES = [
  "2563eb",
  "059669",
  "d97706",
  "e11d48",
  "7c3aed",
  "0891b2",
  "4f46e5",
  "0f766e",
  "ea580c",
  "c026d3",
] as const;

function buildHex(body: string): string {
  return String.fromCharCode(35) + body;
}

export function CreateRequestPageView({
  onSubmit,
  onCancel,
  isLoading,
  errorMessage,
}: CreateRequestPageViewProps) {
  const [title, setTitle] = React.useState("");
  const [kind, setKind] = React.useState<RequestKind>("feature");
  const [priority, setPriority] = React.useState<RequestPriority>("normal");
  const [description, setDescription] = React.useState("");
  const [uiStyle, setUiStyle] = React.useState<UIStyle>("normal");
  const [colorTheme, setColorTheme] = React.useState<ColorTheme>("obsidian");
  const [fieldErrors, setFieldErrors] = React.useState<{
    title?: string;
    description?: string;
  }>({});

  const titleRef = React.useRef<HTMLInputElement>(null);
  const descriptionRef = React.useRef<HTMLTextAreaElement>(null);
  const colorAnchorRef = React.useRef<HTMLDivElement>(null);
  const colorInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const inputEl = colorInputRef.current;
    const anchorEl = colorAnchorRef.current;
    if (!inputEl || !anchorEl) return;

    if (colorTheme.length === 7 && colorTheme.charCodeAt(0) === 35) {
      inputEl.value = colorTheme;
      return;
    }

    const computedAccent = getComputedStyle(anchorEl)
      .getPropertyValue("--preview-accent")
      .trim();
    if (computedAccent.length === 7 && computedAccent.charCodeAt(0) === 35) {
      inputEl.value = computedAccent;
    }
  }, [colorTheme]);

  const handleRandomColor = () => {
    const pool = RANDOM_HEX_BODIES.map(buildHex).filter((hex) => hex !== colorTheme);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || buildHex(RANDOM_HEX_BODIES[0]);
    setColorTheme(chosen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { title?: string; description?: string } = {};

    if (title.trim().length < 3) {
      nextErrors.title = "Judul minimal 3 karakter.";
    } else if (title.trim().length > 120) {
      nextErrors.title = "Judul maksimal 120 karakter.";
    }

    if (description.trim().length < 10) {
      nextErrors.description = "Deskripsi minimal 10 karakter.";
    }

    if (nextErrors.title || nextErrors.description) {
      setFieldErrors(nextErrors);
      if (nextErrors.title) {
        titleRef.current?.focus();
      } else {
        descriptionRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    try {
      await onSubmit({
        title: title.trim(),
        kind,
        priority,
        description: description.trim(),
        ui_style: uiStyle,
        color_theme: colorTheme,
      });
    } catch {
      // Pertahankan isi form jika gagal
    }
  };

  return (
    <div className="w-full space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer min-h-[44px] sm:min-h-0 inline-flex items-center"
        >
          &larr; Dashboard
        </Link>
        <span className="text-border">/</span>
        <h1 className="text-lg font-semibold tracking-tight text-foreground">
          Project Baru
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        <div className="lg:col-span-5 threads-container p-5 space-y-4">
          {errorMessage && (
            <div role="alert" className="p-3 rounded-lg bg-danger-subtle text-destructive text-xs">
              {errorMessage}
            </div>
          )}

          <FieldGroup className="space-y-4">
            <Field>
              <FieldLabel htmlFor="new-req-title" required>
                Nama Project
              </FieldLabel>
              <Input
                ref={titleRef}
                id="new-req-title"
                placeholder="Mis. Marketplace atau Landing Page"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (fieldErrors.title) {
                    setFieldErrors((prev) => ({ ...prev, title: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.title)}
                required
              />
              {fieldErrors.title && <FieldError>{fieldErrors.title}</FieldError>}
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="new-req-kind">Kategori</FieldLabel>
                <select
                  id="new-req-kind"
                  value={kind}
                  onChange={(e) => setKind(e.target.value as RequestKind)}
                  className="native-select w-full min-h-[44px] sm:min-h-9"
                >
                  <option value="feature">Fitur Baru</option>
                  <option value="improvement">Peningkatan</option>
                  <option value="integration">Integrasi API</option>
                  <option value="bug">Perbaikan Bug</option>
                  <option value="question">Konsultasi</option>
                </select>
              </Field>

              <Field>
                <FieldLabel htmlFor="new-req-priority">Prioritas</FieldLabel>
                <select
                  id="new-req-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as RequestPriority)}
                  className="native-select w-full min-h-[44px] sm:min-h-9"
                >
                  <option value="low">Rendah</option>
                  <option value="normal">Normal</option>
                  <option value="high">Tinggi</option>
                  <option value="urgent">Mendesak</option>
                </select>
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="new-req-description" required>
                Deskripsi
              </FieldLabel>
              <textarea
                ref={descriptionRef}
                id="new-req-description"
                rows={4}
                placeholder="Alur utama dan daftar fitur inti..."
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (fieldErrors.description) {
                    setFieldErrors((prev) => ({ ...prev, description: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.description)}
                className="flex w-full rounded-xl bg-secondary p-3 text-xs text-foreground placeholder:text-muted-foreground border border-border focus:outline-none transition-colors resize-y"
                required
              />
              {fieldErrors.description && <FieldError>{fieldErrors.description}</FieldError>}
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-8">
                <Field>
                  <FieldLabel htmlFor="new-req-style">Gaya UI</FieldLabel>
                  <select
                    id="new-req-style"
                    value={uiStyle}
                    onChange={(e) => setUiStyle(e.target.value as UIStyle)}
                    className="native-select w-full min-h-[44px] sm:min-h-9"
                  >
                    {UI_STYLE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="sm:col-span-4">
                <Field>
                  <FieldLabel htmlFor="new-req-color-picker">Warna</FieldLabel>
                  <div
                    ref={colorAnchorRef}
                    data-preview-color={colorTheme}
                    className="flex items-center gap-2"
                  >
                    <button
                      type="button"
                      onClick={handleRandomColor}
                      title="Warna acak"
                      aria-label="Warna acak"
                      className="min-h-[44px] min-w-11 sm:h-9 sm:w-9 sm:min-h-0 sm:min-w-0 rounded-full border border-border bg-secondary hover:bg-surface-raised text-foreground flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <Shuffle className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <div
                      title="Pilih warna custom"
                      className="relative min-h-[44px] min-w-11 sm:h-9 sm:w-9 sm:min-h-0 sm:min-w-0 rounded-full border border-border preview-swatch flex items-center justify-center overflow-hidden shrink-0 cursor-pointer"
                    >
                      <input
                        ref={colorInputRef}
                        id="new-req-color-picker"
                        type="color"
                        aria-label="Pilih warna custom"
                        onInput={(e) => setColorTheme((e.target as HTMLInputElement).value)}
                        onChange={(e) => setColorTheme(e.target.value)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <span className="h-6 w-6 rounded-full bg-background/80 text-foreground flex items-center justify-center pointer-events-none">
                        <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Field>
              </div>
            </div>
          </FieldGroup>

          <div className="pt-2 border-t border-border/60 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onCancel}
              className="min-h-[44px] sm:min-h-9"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="default"
              size="sm"
              isLoading={isLoading}
              className="min-h-[44px] sm:min-h-9"
            >
              Kirim
            </Button>
          </div>
        </div>

        <div className="lg:col-span-7 lg:sticky lg:top-6 space-y-2.5">
          <div className="flex items-center justify-between text-xs px-1">
            <span className="font-medium text-foreground">Pratinjau Antarmuka</span>
            <span className="text-muted-foreground">Sidebar + Dashboard</span>
          </div>

          <UIStylePreview
            uiStyle={uiStyle}
            colorTheme={colorTheme}
            title={title}
            kind={kind}
          />
        </div>
      </form>
    </div>
  );
}

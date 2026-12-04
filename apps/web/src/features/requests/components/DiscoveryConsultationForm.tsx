import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  MessageCircle,
  Plus,
  ShieldAlert,
  X,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/shared/lib/cn";
import type {
  DiscoveryAnswers,
  DiscoveryAttachment,
  DiscoveryProcessBlock,
} from "../types/request.types";
import {
  CONTACT_DAY_OPTIONS,
  DISCOVERY_STEPS,
  PROCESS_BLOCK_FIELDS,
  PROCESS_STEP_ID,
  REVIEW_STEP_ID,
  countAnsweredSteps,
  extractDiscoverySummarySections,
  formatDateEvent,
  formatDayTimeRange,
  getIndustryModule,
  normalizeDiscoveryStepId,
  parseDateEvent,
  parseDayTimeRange,
  validateCoreDiscoveryFields,
  validateDiscoverySubmission,
  type DiscoveryFieldDef,
  type DiscoveryStepId,
  type DiscoveryValidationError,
} from "../utils/discoverySchema";

export type DraftSaveStatus = "idle" | "saving" | "saved" | "error";

export interface DiscoveryConsultationFormProps {
  initialAnswers?: DiscoveryAnswers;
  initialStep?: DiscoveryStepId;
  adminWhatsAppUrl?: string | null;
  adminName?: string | null;
  draftSaveStatus?: DraftSaveStatus;
  lastSavedAtLabel?: string | null;
  isSubmitting: boolean;
  isSubmittedSuccess?: boolean;
  submittedNumber?: string | null;
  submittedId?: string | null;
  errorMessage?: string | null;
  onAnswersChange: (answers: DiscoveryAnswers, currentStep: DiscoveryStepId) => void;
  onStepChange?: (step: DiscoveryStepId, answers: DiscoveryAnswers) => void;
  onUploadFile: (file: File) => Promise<DiscoveryAttachment>;
  onSubmitForm: (answers: DiscoveryAnswers) => Promise<unknown> | void;
  onCancel: () => void;
  onSwitchToSelfService?: () => void;
}

const UNKNOWN_VALUE = "Belum tahu";
const OTHER_OPTION_VALUE = "Lainnya";
const MAX_FILES_PER_FIELD = 5;

function isImageAttachment(att: DiscoveryAttachment): boolean {
  if (att.mime_type?.startsWith("image/")) return true;
  return /\.(png|jpe?g|webp)$/i.test(att.original_name);
}

function getAttachmentContentUrl(assetId: string): string {
  return `/api/v1/assets/${assetId}/content`;
}

export function DiscoveryConsultationForm({
  initialAnswers,
  initialStep = "A",
  adminWhatsAppUrl,
  adminName,
  draftSaveStatus = "idle",
  lastSavedAtLabel,
  isSubmitting,
  isSubmittedSuccess = false,
  submittedNumber,
  submittedId,
  errorMessage,
  onAnswersChange,
  onStepChange,
  onUploadFile,
  onSubmitForm,
  onCancel,
  onSwitchToSelfService,
}: DiscoveryConsultationFormProps) {
  const [answers, setAnswers] = React.useState<DiscoveryAnswers>(() => initialAnswers ?? {});
  const [currentStep, setCurrentStep] = React.useState<DiscoveryStepId>(() =>
    normalizeDiscoveryStepId(initialStep)
  );
  const [touchedFields, setTouchedFields] = React.useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = React.useState(false);
  const [validationErrors, setValidationErrors] = React.useState<DiscoveryValidationError[]>([]);
  const [liveAnnouncement, setLiveAnnouncement] = React.useState("");
  const [uploadingKey, setUploadingKey] = React.useState<string | null>(null);
  const [uploadErrors, setUploadErrors] = React.useState<Record<string, string | null>>({});
  const [pendingFocusField, setPendingFocusField] = React.useState<string | null>(null);

  const stepHeadingRef = React.useRef<HTMLHeadingElement>(null);

  const stepIndex = Math.max(
    0,
    DISCOVERY_STEPS.findIndex((s) => s.id === currentStep)
  );
  const stepDef = DISCOVERY_STEPS[stepIndex] ?? DISCOVERY_STEPS[0];

  React.useEffect(() => {
    if (pendingFocusField) {
      const el = document.getElementById(`field-${pendingFocusField}`);
      if (el) {
        el.focus();
        setPendingFocusField(null);
        return;
      }
    }
    stepHeadingRef.current?.focus();
  }, [currentStep, pendingFocusField]);

  const updateAnswers = React.useCallback(
    (updater: (prev: DiscoveryAnswers) => DiscoveryAnswers) => {
      setAnswers((prev) => {
        const next = updater(prev);
        onAnswersChange(next, currentStep);
        return next;
      });
    },
    [currentStep, onAnswersChange]
  );

  const goToStep = (nextStep: DiscoveryStepId, focusFieldKey?: string) => {
    setCurrentStep(nextStep);
    if (focusFieldKey) {
      setPendingFocusField(focusFieldKey);
    }
    onStepChange?.(nextStep, answers);
  };

  const getFieldError = (fieldKey: string): string | null => {
    const shouldShow = Boolean(touchedFields[fieldKey] || submitAttempted);
    if (!shouldShow) return null;
    const errs = validateDiscoverySubmission(answers);
    const match = errs.find((e) => e.fieldKey === fieldKey);
    return match ? match.message : null;
  };

  const handleFieldBlur = (fieldKey: string) => {
    setTouchedFields((prev) => ({ ...prev, [fieldKey]: true }));
    const errs = validateDiscoverySubmission(answers);
    const match = errs.find((e) => e.fieldKey === fieldKey);
    if (match) {
      setLiveAnnouncement(`${match.label}: ${match.message}`);
    }
  };

  const handleUploadAttachments = async (
    files: FileList | null,
    targetKey: string,
    existing: DiscoveryAttachment[],
    onApply: (next: DiscoveryAttachment[]) => void
  ) => {
    if (!files || files.length === 0) return;
    setUploadErrors((prev) => ({ ...prev, [targetKey]: null }));

    const incoming = Array.from(files);
    if (existing.length + incoming.length > MAX_FILES_PER_FIELD) {
      const limitMsg = `Maksimal ${MAX_FILES_PER_FIELD} berkas per kolom.`;
      setUploadErrors((prev) => ({ ...prev, [targetKey]: limitMsg }));
      setLiveAnnouncement(limitMsg);
      return;
    }

    setUploadingKey(targetKey);
    try {
      const nextList = [...existing];
      for (const file of incoming) {
        const uploaded = await onUploadFile(file);
        nextList.push(uploaded);
      }
      onApply(nextList);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengunggah berkas. Pastikan format PNG, JPG, WebP, atau PDF maks 10 MB.";
      setUploadErrors((prev) => ({ ...prev, [targetKey]: msg }));
      setLiveAnnouncement(msg);
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    const errs = validateDiscoverySubmission(answers);
    setValidationErrors(errs);

    if (errs.length > 0) {
      const first = errs[0];
      setLiveAnnouncement(
        `Masih ada ${errs.length} kolom wajib yang belum lengkap. Mengarahkan ke ${first.label}.`
      );
      if (first.stepId !== currentStep) {
        goToStep(first.stepId, first.fieldKey);
      } else {
        document.getElementById(`field-${first.fieldKey}`)?.focus();
      }
      return;
    }

    await onSubmitForm(answers);
  };

  const waHref = React.useMemo(() => {
    const base = adminWhatsAppUrl?.trim();
    if (!base) return null;
    const biz = answers.business_name?.trim();
    const msg = biz
      ? `Halo Admin GiLabs, saya ingin berkonsultasi mengenai proyek untuk ${biz}.`
      : "Halo Admin GiLabs, saya ingin berkonsultasi mengenai proyek di portal GiLabs.";
    const sep = base.includes("?") ? "&" : "?";
    return `${base}${sep}text=${encodeURIComponent(msg)}`;
  }, [adminWhatsAppUrl, answers.business_name]);

  if (isSubmittedSuccess) {
    return (
      <section className="max-w-2xl mx-auto py-8">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success-subtle text-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-xs font-mono text-muted-foreground">
                {submittedNumber || "KONSULTASI TERTULIS"}
              </p>
              <h1 className="text-lg font-semibold text-foreground">
                Formulir Konsultasi Berhasil Dikirim
              </h1>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Terima kasih. Semua jawaban Anda sudah tersimpan rapi di portal tanpa perlu jadwal meeting.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-4 space-y-2 text-xs">
            <div className="font-semibold text-foreground">Langkah berikutnya:</div>
            <ol className="list-decimal list-inside space-y-1.5 text-muted-foreground">
              <li>Tim engineer kami mempelajari alur bisnis, proses, dan kendala yang Anda kirim.</li>
              <li>
                Jika ada detail teknis yang masih perlu dipastikan, Anda akan menerima pertanyaan lanjutan tertulis di portal (maksimal 2 putaran).
              </li>
              <li>
                Setelah lengkap, kami mengirim ringkasan brief &amp; perkiraan awal (hipotesis) untuk Anda setujui sebelum proyek masuk antrean.
              </li>
            </ol>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            {submittedId && (
              <Link
                href={`/consultations/${submittedId}`}
                className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-border bg-surface hover:bg-secondary text-xs font-medium text-foreground cursor-pointer min-h-[44px]"
              >
                Lihat Ringkasan Terkirim
              </Link>
            )}
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-xs font-semibold text-primary-foreground cursor-pointer min-h-[44px]"
            >
              Kembali ke Dashboard
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const updateProcessBlock = (procName: string, patch: Partial<DiscoveryProcessBlock>) => {
    updateAnswers((prev) => {
      const currentDetails = prev.process_details ?? {};
      const existingBlock = currentDetails[procName] ?? {};
      return {
        ...prev,
        process_details: {
          ...currentDetails,
          [procName]: { ...existingBlock, ...patch },
        },
      };
    });
  };

  const updateOtherDetail = (fieldKey: string, value: string) => {
    updateAnswers((prev) => ({
      ...prev,
      other_details: {
        ...(prev.other_details ?? {}),
        [fieldKey]: value,
      },
    }));
  };

  const renderAttachmentPreviews = (
    files: DiscoveryAttachment[],
    onRemove: (assetId: string) => void
  ) => {
    if (files.length === 0) return null;
    return (
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {files.map((att) => {
          const contentUrl = getAttachmentContentUrl(att.asset_id);
          const isImg = isImageAttachment(att);
          return (
            <li
              key={att.asset_id}
              className="flex items-center gap-2.5 rounded-lg border border-border bg-card p-1.5 pr-2 text-xs text-foreground min-w-0"
            >
              <a
                href={contentUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={`Pratinjau ${att.original_name}`}
                className="flex items-center gap-2.5 min-w-0 flex-1 group cursor-pointer"
              >
                {isImg ? (
                  <ProgressiveImage
                    src={contentUrl}
                    alt={att.original_name}
                    width={40}
                    height={40}
                    loading="lazy"
                    decoding="async"
                    wrapperClassName="h-10 w-10 rounded-md border border-border bg-surface shrink-0"
                    className="h-10 w-10 rounded-md object-cover"
                  />
                ) : (
                  <span className="h-10 w-10 rounded-md border border-border bg-surface-raised flex items-center justify-center shrink-0 text-muted-foreground">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-foreground group-hover:text-primary">
                    {att.original_name}
                  </span>
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <span>Pratinjau</span>
                    <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                  </span>
                </span>
              </a>
              <button
                type="button"
                aria-label={`Hapus berkas ${att.original_name}`}
                onClick={() => onRemove(att.asset_id)}
                className="text-muted-foreground hover:text-destructive p-1 cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    );
  };

  const renderField = (field: DiscoveryFieldDef) => {
    const fieldId = `field-${field.key}`;
    const hintId = `hint-${field.key}`;
    const errId = `err-${field.key}`;
    const errMsg = getFieldError(field.key);
    const fieldUploadErr = uploadErrors[field.key] ?? null;
    const describedBy = errMsg || fieldUploadErr ? `${hintId} ${errId}` : hintId;
    const strValue = typeof answers[field.key] === "string" ? (answers[field.key] as string) : "";
    const arrValue = Array.isArray(answers[field.key])
      ? (answers[field.key] as string[])
      : [];

    if (field.type === "single_choice" || field.type === "range") {
      const options = field.options ?? [];
      const useSelect = options.length >= 6;

      if (useSelect) {
        return (
          <div
            key={field.key}
            className="grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-6 px-5 sm:px-6 py-4 items-start"
          >
            <div className="md:col-span-5 space-y-0.5">
              <label htmlFor={fieldId} className="block text-sm font-medium text-foreground">
                {field.label}
                {field.required && (
                  <span className="text-destructive ml-1" aria-hidden="true">
                    *
                  </span>
                )}
              </label>
              <p id={hintId} className="text-xs text-muted-foreground leading-relaxed">
                {field.hint}
              </p>
            </div>
            <div className="md:col-span-7 space-y-1.5">
              <select
                id={fieldId}
                name={field.key}
                value={strValue}
                required={field.required}
                onChange={(e) => {
                  const val = e.target.value;
                  updateAnswers((prev) => ({ ...prev, [field.key]: val }));
                }}
                onBlur={() => handleFieldBlur(field.key)}
                aria-invalid={errMsg ? "true" : "false"}
                aria-describedby={describedBy}
                className="native-select w-full min-h-[44px] sm:min-h-10 text-sm cursor-pointer"
              >
                <option value="">Pilih salah satu...</option>
                {options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {strValue === OTHER_OPTION_VALUE && (
                <Input
                  id={`${fieldId}-other`}
                  name={`${field.key}_other`}
                  type="text"
                  aria-label={`Sebutkan lainnya untuk ${field.label}`}
                  value={answers.other_details?.[field.key] ?? ""}
                  placeholder="Sebutkan lainnya..."
                  onChange={(e) => updateOtherDetail(field.key, e.target.value)}
                  className="min-h-[44px] sm:min-h-10"
                />
              )}
              {errMsg && (
                <p id={errId} role="alert" className="text-xs text-destructive font-medium">
                  {errMsg}
                </p>
              )}
            </div>
          </div>
        );
      }

      return (
        <fieldset
          key={field.key}
          className="px-5 sm:px-6 py-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-6 items-start">
            <div className="md:col-span-5 space-y-0.5">
              <legend className="text-sm font-medium text-foreground">
                {field.label}
                {field.required && (
                  <span className="text-destructive ml-1" aria-hidden="true">
                    *
                  </span>
                )}
              </legend>
              <p id={hintId} className="text-xs text-muted-foreground leading-relaxed">
                {field.hint}
              </p>
            </div>
            <div className="md:col-span-7 space-y-1.5">
              <div className="space-y-1">
                {options.map((opt, optIdx) => {
                  const optId = `${fieldId}-${optIdx}`;
                  const checked = strValue === opt;
                  return (
                    <label
                      key={opt}
                      htmlFor={optId}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors cursor-pointer min-h-[44px] sm:min-h-9",
                        checked
                          ? "text-foreground font-medium"
                          : "text-muted-foreground hover:text-foreground hover:bg-surface"
                      )}
                    >
                      <input
                        id={optId}
                        type="radio"
                        name={field.key}
                        value={opt}
                        checked={checked}
                        aria-invalid={errMsg ? "true" : "false"}
                        aria-describedby={describedBy}
                        onChange={() => {
                          updateAnswers((prev) => ({ ...prev, [field.key]: opt }));
                        }}
                        className="accent-primary h-4 w-4 shrink-0 cursor-pointer"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
              {strValue === OTHER_OPTION_VALUE && (
                <Input
                  id={`${fieldId}-other`}
                  name={`${field.key}_other`}
                  type="text"
                  aria-label={`Sebutkan lainnya untuk ${field.label}`}
                  value={answers.other_details?.[field.key] ?? ""}
                  placeholder="Sebutkan lainnya..."
                  onChange={(e) => updateOtherDetail(field.key, e.target.value)}
                  className="min-h-[44px] sm:min-h-10"
                />
              )}
              {errMsg && (
                <p id={errId} role="alert" className="text-xs text-destructive font-medium">
                  {errMsg}
                </p>
              )}
            </div>
          </div>
        </fieldset>
      );
    }

    if (field.type === "multi_choice") {
      const options = field.options ?? [];
      const maxSelect = field.maxSelect;
      const reachedMax = Boolean(maxSelect && arrValue.length >= maxSelect);
      return (
        <fieldset
          key={field.key}
          className="px-5 sm:px-6 py-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-6 items-start">
            <div className="md:col-span-5 space-y-0.5">
              <legend className="text-sm font-medium text-foreground">
                {field.label}
                {field.required && (
                  <span className="text-destructive ml-1" aria-hidden="true">
                    *
                  </span>
                )}
              </legend>
              <p id={hintId} className="text-xs text-muted-foreground leading-relaxed">
                {field.hint}
                {maxSelect ? ` (${arrValue.length}/${maxSelect} dipilih)` : ""}
              </p>
            </div>
            <div className="md:col-span-7 space-y-1.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1">
                {options.map((opt, optIdx) => {
                  const optId = `${fieldId}-${optIdx}`;
                  const checked = arrValue.includes(opt);
                  const disabled = !checked && reachedMax;
                  return (
                    <label
                      key={opt}
                      htmlFor={optId}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors min-h-[44px] sm:min-h-9",
                        disabled ? "opacity-45 cursor-not-allowed" : "cursor-pointer",
                        checked
                          ? "text-foreground font-medium"
                          : "text-muted-foreground hover:text-foreground hover:bg-surface"
                      )}
                    >
                      <input
                        id={optId}
                        type="checkbox"
                        name={field.key}
                        value={opt}
                        checked={checked}
                        disabled={disabled}
                        aria-invalid={errMsg ? "true" : "false"}
                        aria-describedby={describedBy}
                        onChange={() => {
                          updateAnswers((prev) => {
                            const prevArr = Array.isArray(prev[field.key])
                              ? ([...(prev[field.key] as string[])])
                              : [];
                            const nextArr = prevArr.includes(opt)
                              ? prevArr.filter((v) => v !== opt)
                              : maxSelect && prevArr.length >= maxSelect
                              ? prevArr
                              : [...prevArr, opt];
                            return { ...prev, [field.key]: nextArr };
                          });
                        }}
                        className="accent-primary h-4 w-4 shrink-0 cursor-pointer"
                      />
                      <span className="leading-snug">{opt}</span>
                    </label>
                  );
                })}
              </div>
              {arrValue.includes(OTHER_OPTION_VALUE) && (
                <Input
                  id={`${fieldId}-other`}
                  name={`${field.key}_other`}
                  type="text"
                  aria-label={`Sebutkan lainnya untuk ${field.label}`}
                  value={answers.other_details?.[field.key] ?? ""}
                  placeholder="Sebutkan lainnya..."
                  onChange={(e) => updateOtherDetail(field.key, e.target.value)}
                  className="min-h-[44px] sm:min-h-10"
                />
              )}
              {errMsg && (
                <p id={errId} role="alert" className="text-xs text-destructive font-medium">
                  {errMsg}
                </p>
              )}
            </div>
          </div>
        </fieldset>
      );
    }

    if (field.type === "upload") {
      const files = Array.isArray(answers[field.key])
        ? (answers[field.key] as DiscoveryAttachment[])
        : [];
      const linkVal =
        field.linksKey && typeof answers[field.linksKey] === "string"
          ? (answers[field.linksKey] as string)
          : "";
      const isUploading = uploadingKey === field.key;

      return (
        <div
          key={field.key}
          className="grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-6 px-5 sm:px-6 py-4 items-start"
        >
          <div className="md:col-span-5 space-y-0.5">
            <label htmlFor={fieldId} className="block text-sm font-medium text-foreground">
              {field.label}
            </label>
            <p id={hintId} className="text-xs text-muted-foreground leading-relaxed">
              {field.hint}
            </p>
          </div>
          <div className="md:col-span-7 space-y-2">
            <div
              className={cn(
                "rounded-xl border border-dashed bg-surface px-3 py-2.5 space-y-2.5",
                fieldUploadErr ? "border-danger/60" : "border-border"
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <label
                    htmlFor={fieldId}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-secondary text-xs font-medium text-foreground cursor-pointer min-h-[44px] sm:min-h-8 shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isUploading ? "Mengunggah..." : "Tambah Berkas"}</span>
                    <input
                      id={fieldId}
                      name={field.key}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,application/pdf"
                      multiple
                      disabled={isUploading || isSubmitting}
                      aria-invalid={fieldUploadErr ? "true" : "false"}
                      aria-describedby={describedBy}
                      onChange={(e) => {
                        void handleUploadAttachments(e.target.files, field.key, files, (next) => {
                          updateAnswers((prev) => ({ ...prev, [field.key]: next }));
                        });
                        e.target.value = "";
                      }}
                      className="sr-only"
                    />
                  </label>
                  <span className="text-xs text-muted-foreground">
                    PNG, JPG, WebP, PDF (maks 10 MB)
                  </span>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                  {files.length}/{MAX_FILES_PER_FIELD}
                </span>
              </div>

              {renderAttachmentPreviews(files, (assetId) =>
                updateAnswers((prev) => ({
                  ...prev,
                  [field.key]: files.filter((f) => f.asset_id !== assetId),
                }))
              )}
            </div>

            {fieldUploadErr && (
              <p id={errId} role="alert" className="text-xs text-destructive font-medium">
                {fieldUploadErr}
              </p>
            )}

            {field.linksKey && (
              <div className="space-y-1">
                <label
                  htmlFor={`field-${field.linksKey}`}
                  className="block text-xs text-muted-foreground"
                >
                  Atau tempel tautan Google Drive (opsional)
                </label>
                <Input
                  id={`field-${field.linksKey}`}
                  name={field.linksKey}
                  type="url"
                  value={linkVal}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder={field.placeholder || "Contoh: https://drive.google.com/..."}
                  onChange={(e) => {
                    const lk = field.linksKey!;
                    const val = e.target.value;
                    updateAnswers((prev) => ({ ...prev, [lk]: val }));
                  }}
                  className="min-h-11 sm:min-h-10"
                />
              </div>
            )}
          </div>
        </div>
      );
    }

    const isUnknown = strValue === UNKNOWN_VALUE;
    const renderUnknownToggle = () => {
      if (!field.allowUnknownToggle) return null;
      return (
        <div className="pt-0.5">
          <button
            type="button"
            aria-pressed={isUnknown}
            onClick={() =>
              updateAnswers((prev) => ({
                ...prev,
                [field.key]: isUnknown ? "" : UNKNOWN_VALUE,
              }))
            }
            className={cn(
              "inline-flex items-center px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer min-h-9 sm:min-h-8",
              isUnknown
                ? "border-primary bg-primary/10 text-foreground font-medium"
                : "border-border bg-surface text-muted-foreground hover:text-foreground hover:bg-secondary/60"
            )}
          >
            {isUnknown ? "✓ Belum tahu" : "Belum tahu"}
          </button>
        </div>
      );
    };

    if (field.type === "day_time_range") {
      const parsed = parseDayTimeRange(strValue);
      const applySchedule = (next: { days: string[]; startTime: string; endTime: string }) => {
        const formatted = formatDayTimeRange(next);
        updateAnswers((prev) => ({ ...prev, [field.key]: formatted }));
      };

      return (
        <fieldset key={field.key} className="px-5 sm:px-6 py-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-6 items-start">
            <div className="md:col-span-5 space-y-0.5">
              <legend className="text-sm font-medium text-foreground">
                {field.label}
                {field.required && (
                  <span className="text-destructive ml-1" aria-hidden="true">
                    *
                  </span>
                )}
              </legend>
              <p id={hintId} className="text-xs text-muted-foreground leading-relaxed">
                {field.hint}
              </p>
            </div>
            <div className="md:col-span-7 space-y-2.5">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-muted-foreground">
                  Pilih hari
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CONTACT_DAY_OPTIONS.map((day) => {
                    const checked = !isUnknown && parsed.days.includes(day);
                    const dayId = `${fieldId}-day-${day.toLowerCase()}`;
                    return (
                      <label
                        key={day}
                        htmlFor={dayId}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors cursor-pointer min-h-11 sm:min-h-9",
                          checked
                            ? "border-primary bg-primary/10 text-foreground font-medium"
                            : "border-border bg-surface text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                        )}
                      >
                        <input
                          id={dayId}
                          type="checkbox"
                          name={`${field.key}_days`}
                          value={day}
                          checked={checked}
                          onChange={() => {
                            const nextDays = checked
                              ? parsed.days.filter((d) => d !== day)
                              : [...parsed.days, day];
                            applySchedule({
                              days: nextDays,
                              startTime: isUnknown ? "" : parsed.startTime,
                              endTime: isUnknown ? "" : parsed.endTime,
                            });
                          }}
                          className="accent-primary h-3.5 w-3.5 shrink-0 cursor-pointer"
                        />
                        <span>{day}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label
                    htmlFor={`${fieldId}-start-time`}
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Jam mulai (WIB)
                  </label>
                  <Input
                    id={`${fieldId}-start-time`}
                    name={`${field.key}_start_time`}
                    type="time"
                    value={isUnknown ? "" : parsed.startTime}
                    aria-describedby={describedBy}
                    onChange={(e) => {
                      applySchedule({
                        days: isUnknown ? [] : parsed.days,
                        startTime: e.target.value,
                        endTime: isUnknown ? "" : parsed.endTime,
                      });
                    }}
                    onBlur={() => handleFieldBlur(field.key)}
                    className="min-h-11 sm:min-h-10 cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor={`${fieldId}-end-time`}
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Jam selesai (WIB)
                  </label>
                  <Input
                    id={`${fieldId}-end-time`}
                    name={`${field.key}_end_time`}
                    type="time"
                    value={isUnknown ? "" : parsed.endTime}
                    aria-describedby={describedBy}
                    onChange={(e) => {
                      applySchedule({
                        days: isUnknown ? [] : parsed.days,
                        startTime: isUnknown ? "" : parsed.startTime,
                        endTime: e.target.value,
                      });
                    }}
                    onBlur={() => handleFieldBlur(field.key)}
                    className="min-h-11 sm:min-h-10 cursor-pointer"
                  />
                </div>
              </div>

              {renderUnknownToggle()}

              {errMsg && (
                <p id={errId} role="alert" className="text-xs text-destructive font-medium">
                  {errMsg}
                </p>
              )}
            </div>
          </div>
        </fieldset>
      );
    }

    if (field.type === "date_event") {
      const parsed = parseDateEvent(strValue);
      const applyDateEvent = (next: { date: string; note: string }) => {
        const formatted = formatDateEvent(next);
        updateAnswers((prev) => ({ ...prev, [field.key]: formatted }));
      };

      return (
        <div
          key={field.key}
          className="grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-6 px-5 sm:px-6 py-4 items-start"
        >
          <div className="md:col-span-5 space-y-0.5">
            <label htmlFor={fieldId} className="block text-sm font-medium text-foreground">
              {field.label}
              {field.required && (
                <span className="text-destructive ml-1" aria-hidden="true">
                  *
                </span>
              )}
            </label>
            <p id={hintId} className="text-xs text-muted-foreground leading-relaxed">
              {field.hint}
            </p>
          </div>
          <div className="md:col-span-7 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="sm:col-span-5 space-y-1">
                <label
                  htmlFor={fieldId}
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Tanggal
                </label>
                <Input
                  id={fieldId}
                  name={field.key}
                  type="date"
                  value={isUnknown ? "" : parsed.date}
                  aria-invalid={errMsg ? "true" : "false"}
                  aria-describedby={describedBy}
                  onChange={(e) => {
                    applyDateEvent({
                      date: e.target.value,
                      note: isUnknown ? "" : parsed.note,
                    });
                  }}
                  onBlur={() => handleFieldBlur(field.key)}
                  className="min-h-11 sm:min-h-10 cursor-pointer"
                />
              </div>
              <div className="sm:col-span-7 space-y-1">
                <label
                  htmlFor={`${fieldId}-note`}
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Keterangan peristiwa (opsional)
                </label>
                <Input
                  id={`${fieldId}-note`}
                  name={`${field.key}_note`}
                  type="text"
                  value={isUnknown ? "" : parsed.note}
                  placeholder={field.placeholder}
                  onChange={(e) => {
                    applyDateEvent({
                      date: isUnknown ? "" : parsed.date,
                      note: e.target.value,
                    });
                  }}
                  onBlur={() => handleFieldBlur(field.key)}
                  className="min-h-11 sm:min-h-10"
                />
              </div>
            </div>

            {renderUnknownToggle()}

            {errMsg && (
              <p id={errId} role="alert" className="text-xs text-destructive font-medium">
                {errMsg}
              </p>
            )}
          </div>
        </div>
      );
    }

    const isLong = field.type === "long_text" || field.type === "links";

    return (
      <div
        key={field.key}
        className="grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-6 px-5 sm:px-6 py-4 items-start"
      >
        <div className="md:col-span-5 space-y-1">
          <label htmlFor={fieldId} className="block text-sm font-medium text-foreground">
            {field.label}
            {field.required && (
              <span className="text-destructive ml-1" aria-hidden="true">
                *
              </span>
            )}
          </label>
          <p id={hintId} className="text-xs text-muted-foreground leading-relaxed">
            {field.hint}
          </p>
        </div>

        <div className="md:col-span-7 space-y-1.5">
          {isLong ? (
            <textarea
              id={fieldId}
              name={field.key}
              rows={field.type === "links" ? 2 : 3}
              required={field.required}
              value={strValue}
              placeholder={field.placeholder}
              autoCorrect={field.type === "links" ? "off" : undefined}
              autoCapitalize={field.type === "links" ? "none" : undefined}
              spellCheck={field.type === "links" ? false : undefined}
              aria-invalid={errMsg ? "true" : "false"}
              aria-describedby={describedBy}
              onChange={(e) => {
                const val = e.target.value;
                updateAnswers((prev) => ({ ...prev, [field.key]: val }));
              }}
              onBlur={() => handleFieldBlur(field.key)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
            />
          ) : (
            <Input
              id={fieldId}
              name={field.key}
              type="text"
              inputMode={field.type === "number" ? "numeric" : undefined}
              autoComplete={field.autoComplete}
              required={field.required}
              value={strValue}
              placeholder={field.placeholder}
              aria-invalid={errMsg ? "true" : "false"}
              aria-describedby={describedBy}
              onChange={(e) => {
                const val = e.target.value;
                updateAnswers((prev) => ({ ...prev, [field.key]: val }));
              }}
              onBlur={() => handleFieldBlur(field.key)}
              className="min-h-11 sm:min-h-10"
            />
          )}

          {renderUnknownToggle()}

          {errMsg && (
            <p id={errId} role="alert" className="text-xs text-destructive font-medium">
              {errMsg}
            </p>
          )}
        </div>
      </div>
    );
  };

  const renderStepDExtras = () => {
    const selectedProcs = answers.selected_processes ?? [];
    const industryMod = getIndustryModule(answers.industry);

    return (
      <>
        {selectedProcs.map((procName, procIdx) => {
          const block = answers.process_details?.[procName] ?? {};
          const procUploadKey = `proc-${procIdx}`;
          const procUploadErr = uploadErrors[procUploadKey] ?? null;
          const procFiles = block.sample_files ?? [];

          return (
            <fieldset
              key={procName}
              className="px-5 sm:px-6 py-5 space-y-4 bg-surface/40"
            >
              <legend className="text-sm font-semibold text-foreground">
                Rincian Proses {procIdx + 1}: {procName}
              </legend>

              <div className="space-y-1.5">
                <label
                  htmlFor={`proc-${procIdx}-story`}
                  className="block text-xs font-medium text-foreground"
                >
                  Ceritakan langkah dari awal sampai akhir
                </label>
                <textarea
                  id={`proc-${procIdx}-story`}
                  name={`proc_${procIdx}_story`}
                  rows={3}
                  value={block.steps_story ?? ""}
                  onChange={(e) => updateProcessBlock(procName, { steps_story: e.target.value })}
                  placeholder="Boleh berupa poin singkat langkah 1, 2, 3..."
                  className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor={`proc-${procIdx}-actors`}
                    className="block text-xs font-medium text-foreground"
                  >
                    Siapa yang mengerjakan tiap langkah (peran saja)
                  </label>
                  <Input
                    id={`proc-${procIdx}-actors`}
                    name={`proc_${procIdx}_actors`}
                    value={block.actors_roles ?? ""}
                    onChange={(e) => updateProcessBlock(procName, { actors_roles: e.target.value })}
                    placeholder="Contoh: Sales -> Admin -> Gudang"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor={`proc-${procIdx}-people`}
                    className="block text-xs font-medium text-foreground"
                  >
                    Jumlah orang yang terlibat
                  </label>
                  <Input
                    id={`proc-${procIdx}-people`}
                    name={`proc_${procIdx}_people`}
                    type="text"
                    inputMode="numeric"
                    value={block.people_involved ?? ""}
                    onChange={(e) =>
                      updateProcessBlock(procName, { people_involved: e.target.value })
                    }
                    placeholder="Contoh: 4"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-foreground">
                  Alat yang dipakai
                </span>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {PROCESS_BLOCK_FIELDS.toolOptions.map((tool) => {
                    const tools = block.tools_used ?? [];
                    const checked = tools.includes(tool);
                    return (
                      <label
                        key={tool}
                        className={cn(
                          "inline-flex items-center gap-2 py-1 text-xs cursor-pointer min-h-8",
                          checked ? "text-foreground font-medium" : "text-muted-foreground"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const nextTools = checked
                              ? tools.filter((t) => t !== tool)
                              : [...tools, tool];
                            updateProcessBlock(procName, { tools_used: nextTools });
                          }}
                          className="accent-primary h-4 w-4 cursor-pointer"
                        />
                        <span>{tool}</span>
                      </label>
                    );
                  })}
                </div>
                {(block.tools_used ?? []).includes(OTHER_OPTION_VALUE) && (
                  <Input
                    id={`proc-${procIdx}-tools-other`}
                    name={`proc_${procIdx}_tools_other`}
                    type="text"
                    aria-label={`Sebutkan alat lainnya untuk ${procName}`}
                    value={block.tools_used_other ?? ""}
                    placeholder="Sebutkan alat lainnya..."
                    onChange={(e) =>
                      updateProcessBlock(procName, { tools_used_other: e.target.value })
                    }
                    className="min-h-[44px] sm:min-h-10"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor={`proc-${procIdx}-freq`}
                    className="block text-xs font-medium text-foreground"
                  >
                    Seberapa sering proses ini terjadi
                  </label>
                  <select
                    id={`proc-${procIdx}-freq`}
                    value={block.frequency ?? ""}
                    onChange={(e) => updateProcessBlock(procName, { frequency: e.target.value })}
                    className="native-select w-full min-h-[44px] sm:min-h-10 text-xs cursor-pointer"
                  >
                    <option value="">Pilih frekuensi...</option>
                    {PROCESS_BLOCK_FIELDS.frequencyOptions.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor={`proc-${procIdx}-dur`}
                    className="block text-xs font-medium text-foreground"
                  >
                    Waktu yang dihabiskan setiap kali
                  </label>
                  <select
                    id={`proc-${procIdx}-dur`}
                    value={block.duration_per_run ?? ""}
                    onChange={(e) =>
                      updateProcessBlock(procName, { duration_per_run: e.target.value })
                    }
                    className="native-select w-full min-h-[44px] sm:min-h-10 text-xs cursor-pointer"
                  >
                    <option value="">Pilih durasi...</option>
                    {PROCESS_BLOCK_FIELDS.durationOptions.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor={`proc-${procIdx}-bottleneck`}
                    className="block text-xs font-medium text-foreground"
                  >
                    Bagian yang paling sering macet atau salah
                  </label>
                  <textarea
                    id={`proc-${procIdx}-bottleneck`}
                    rows={2}
                    value={block.bottleneck ?? ""}
                    onChange={(e) => updateProcessBlock(procName, { bottleneck: e.target.value })}
                    placeholder="Contoh: salah ketik harga saat diskon cabang"
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor={`proc-${procIdx}-edge`}
                    className="block text-xs font-medium text-foreground"
                  >
                    Pengecualian atau kasus aneh yang sering muncul
                  </label>
                  <textarea
                    id={`proc-${procIdx}-edge`}
                    rows={2}
                    value={block.edge_cases ?? ""}
                    onChange={(e) => updateProcessBlock(procName, { edge_cases: e.target.value })}
                    placeholder="Contoh: retur sebagian, pesanan lewat telepon"
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div
                  className={cn(
                    "rounded-xl border border-dashed bg-card px-3 py-2.5 space-y-2",
                    procUploadErr ? "border-danger/60" : "border-border"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border bg-surface hover:bg-secondary text-xs font-medium text-foreground cursor-pointer">
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {uploadingKey === procUploadKey ? "Mengunggah..." : "Tambah Contoh"}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,application/pdf"
                          multiple
                          onChange={(e) => {
                            void handleUploadAttachments(
                              e.target.files,
                              procUploadKey,
                              procFiles,
                              (next) => updateProcessBlock(procName, { sample_files: next })
                            );
                            e.target.value = "";
                          }}
                          className="sr-only"
                        />
                      </label>
                      <span className="text-xs text-muted-foreground">
                        Contoh dokumen/foto (samarkan data pribadi)
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {procFiles.length}/{MAX_FILES_PER_FIELD}
                    </span>
                  </div>

                  {renderAttachmentPreviews(procFiles, (assetId) =>
                    updateProcessBlock(procName, {
                      sample_files: procFiles.filter((f) => f.asset_id !== assetId),
                    })
                  )}
                </div>

                {procUploadErr && (
                  <p role="alert" className="text-xs text-destructive font-medium">
                    {procUploadErr}
                  </p>
                )}

                <div className="space-y-1 pt-0.5">
                  <label
                    htmlFor={`proc-${procIdx}-sample-links`}
                    className="block text-xs text-muted-foreground"
                  >
                    Atau tempel tautan Google Drive (opsional)
                  </label>
                  <Input
                    id={`proc-${procIdx}-sample-links`}
                    name={`proc_${procIdx}_sample_links`}
                    type="url"
                    value={block.sample_links ?? ""}
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="Contoh: https://drive.google.com/..."
                    onChange={(e) =>
                      updateProcessBlock(procName, { sample_links: e.target.value })
                    }
                    className="min-h-11 sm:min-h-10"
                  />
                </div>
              </div>
            </fieldset>
          );
        })}

        <fieldset className="px-5 sm:px-6 py-5 space-y-3">
          <div className="space-y-0.5">
            <legend className="text-sm font-semibold text-foreground">
              {industryMod.title}
            </legend>
            <p className="text-xs text-muted-foreground">
              Pertanyaan tambahan singkat sesuai industri yang Anda pilih di Langkah A (opsional).
            </p>
          </div>
          <div className="divide-y divide-border/40">
            {industryMod.fields.map((mf) => (
              <div
                key={mf.key}
                className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 py-3 first:pt-1 last:pb-0 items-center"
              >
                <label
                  htmlFor={`ind-${mf.key}`}
                  className="md:col-span-5 text-xs font-medium text-foreground"
                >
                  {mf.label}
                </label>
                <div className="md:col-span-7">
                  <Input
                    id={`ind-${mf.key}`}
                    name={mf.key}
                    value={answers.industry_module?.[mf.key] ?? ""}
                    placeholder={mf.placeholder}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateAnswers((prev) => ({
                        ...prev,
                        industry_module: {
                          ...(prev.industry_module ?? {}),
                          [mf.key]: val,
                        },
                      }));
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </fieldset>
      </>
    );
  };

  const renderStepLReview = () => {
    const sections = extractDiscoverySummarySections(answers);
    const consentBriefErr = getFieldError("consent_brief_usage");
    const consentSecErr = getFieldError("consent_no_secrets");

    return (
      <div className="divide-y divide-border/50">
        {validationErrors.length > 0 && (
          <div
            role="alert"
            className="bg-danger-subtle px-5 sm:px-6 py-4 space-y-2 text-xs"
          >
            <div className="font-semibold text-destructive">
              Lengkapi {validationErrors.length} bagian wajib berikut sebelum mengirim:
            </div>
            <ul className="space-y-1">
              {validationErrors.map((ve) => (
                <li key={`${ve.stepId}-${ve.fieldKey}`}>
                  <button
                    type="button"
                    onClick={() => goToStep(ve.stepId, ve.fieldKey)}
                    className="underline text-foreground hover:text-primary font-medium cursor-pointer text-left"
                  >
                    Langkah {ve.stepId} - {ve.label}: {ve.message}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {sections.map((sec) => (
          <div key={sec.stepId} className="px-5 sm:px-6 py-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-foreground">{sec.title}</h3>
              <button
                type="button"
                onClick={() => goToStep(sec.stepId)}
                className="text-xs font-medium text-link hover:underline cursor-pointer"
              >
                Sunting
              </button>
            </div>
            {sec.entries.length === 0 ? (
              <p className="text-xs text-muted-foreground">Belum ada isian (opsional).</p>
            ) : (
              <dl className="space-y-1.5 text-xs">
                {sec.entries.map((entry) => (
                  <div key={entry.label} className="grid grid-cols-1 md:grid-cols-12 gap-1 md:gap-6">
                    <dt className="md:col-span-5 text-muted-foreground">{entry.label}</dt>
                    <dd className="md:col-span-7 text-foreground whitespace-pre-wrap break-words">
                      {entry.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        ))}

        <fieldset className="px-5 sm:px-6 py-5 space-y-3">
          <legend className="text-xs font-semibold text-foreground">
            Persetujuan Pengiriman *
          </legend>

          <div className="space-y-1">
            <label
              htmlFor="field-consent_brief_usage"
              className="flex items-start gap-2.5 text-xs text-foreground cursor-pointer"
            >
              <input
                id="field-consent_brief_usage"
                type="checkbox"
                name="consent_brief_usage"
                checked={Boolean(answers.consent_brief_usage)}
                aria-invalid={consentBriefErr ? "true" : "false"}
                onChange={(e) => {
                  const checked = e.target.checked;
                  updateAnswers((prev) => ({ ...prev, consent_brief_usage: checked }));
                }}
                className="mt-0.5 accent-primary h-4 w-4 shrink-0 cursor-pointer"
              />
              <span className="leading-relaxed">
                Saya setuju jawaban formulir ini dipakai tim GiLabs untuk menyusun brief proyek dan perkiraan awal (bersifat hipotesis awal, bukan janji final).
              </span>
            </label>
            {consentBriefErr && (
              <p role="alert" className="text-xs text-destructive font-medium pl-6">
                {consentBriefErr}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label
              htmlFor="field-consent_no_secrets"
              className="flex items-start gap-2.5 text-xs text-foreground cursor-pointer"
            >
              <input
                id="field-consent_no_secrets"
                type="checkbox"
                name="consent_no_secrets"
                checked={Boolean(answers.consent_no_secrets)}
                aria-invalid={consentSecErr ? "true" : "false"}
                onChange={(e) => {
                  const checked = e.target.checked;
                  updateAnswers((prev) => ({ ...prev, consent_no_secrets: checked }));
                }}
                className="mt-0.5 accent-primary h-4 w-4 shrink-0 cursor-pointer"
              />
              <span className="leading-relaxed">
                Saya menyatakan tidak menuliskan kata sandi, token, atau kunci rahasia API apa pun di dalam formulir ini.
              </span>
            </label>
            {consentSecErr && (
              <p role="alert" className="text-xs text-destructive font-medium pl-6">
                {consentSecErr}
              </p>
            )}
          </div>
        </fieldset>
      </div>
    );
  };

  const answeredCount = countAnsweredSteps(answers);
  const draftBadgeLabel =
    draftSaveStatus === "saving"
      ? "Menyimpan..."
      : draftSaveStatus === "saved"
      ? lastSavedAtLabel
        ? `Draf · ${lastSavedAtLabel}`
        : "Draf tersimpan"
      : draftSaveStatus === "error"
      ? "Gagal simpan draf"
      : `Draf · ${answeredCount}/${DISCOVERY_STEPS.length}`;

  const handleSkipToReview = () => {
    const coreErrs = validateCoreDiscoveryFields(answers);
    if (coreErrs.length > 0) {
      setSubmitAttempted(true);
      setValidationErrors(coreErrs);
      const first = coreErrs[0];
      setLiveAnnouncement(
        `Lengkapi ${coreErrs.length} kolom inti terlebih dahulu. Mengarahkan ke ${first.label}.`
      );
      if (first.stepId !== currentStep) {
        goToStep(first.stepId, first.fieldKey);
      } else {
        document.getElementById(`field-${first.fieldKey}`)?.focus();
      }
      return;
    }
    setValidationErrors([]);
    goToStep(REVIEW_STEP_ID);
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-3" noValidate>
      <div className="sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </div>

      {/* Slim top bar above the card */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer min-h-9"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Dashboard</span>
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card hover:bg-secondary px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors cursor-pointer min-h-9"
              title={adminName ? `Hubungi ${adminName} lewat WhatsApp` : "Hubungi Admin GiLabs lewat WhatsApp"}
            >
              <MessageCircle className="h-3.5 w-3.5 text-success shrink-0" aria-hidden="true" />
              <span>Chat Admin via WhatsApp</span>
              <ExternalLink className="h-3 w-3 text-muted-foreground shrink-0" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger-subtle px-4 py-2.5 text-xs text-destructive"
        >
          {errorMessage}
        </div>
      )}

      {/* Main lean card */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        {/* Card header */}
        <header className="px-5 sm:px-6 pt-5 pb-3.5 border-b border-border/60 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <h1 className="text-base font-semibold text-foreground">
                Formulir Konsultasi Proyek
              </h1>
              <p className="text-xs text-muted-foreground">
                Langkah {stepIndex + 1} dari {DISCOVERY_STEPS.length} · {stepDef.durationLabel}
              </p>
            </div>
            <span
              role="status"
              aria-live="polite"
              className={cn(
                "inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-medium tabular-nums shrink-0",
                draftSaveStatus === "error"
                  ? "border-danger/30 bg-danger-subtle text-destructive"
                  : "border-warning/30 bg-warning-subtle text-warning"
              )}
            >
              {draftBadgeLabel}
            </span>
          </div>

          <progress
            className="discovery-progress w-full h-1.5"
            max={DISCOVERY_STEPS.length}
            value={stepIndex + 1}
            aria-label="Progres pengisian formulir konsultasi"
          />

          <nav aria-label="Navigasi langkah formulir" className="overflow-x-auto -mx-1 px-1">
            <ol className="flex items-center gap-1 min-w-max">
              {DISCOVERY_STEPS.map((s) => {
                const isCurrent = s.id === currentStep;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      aria-current={isCurrent ? "step" : undefined}
                      onClick={() => goToStep(s.id)}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer min-h-9 sm:min-h-8",
                        isCurrent
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground hover:bg-surface"
                      )}
                    >
                      {s.id}. {s.shortTitle}
                      {s.optional && (
                        <span className="ml-1 opacity-75">(opsional)</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </header>

        {/* Compact inline security note on Step A */}
        {stepDef.id === "A" && (
          <div
            role="note"
            className="border-b border-warning/25 bg-warning-subtle px-5 sm:px-6 py-2.5 flex items-start gap-2 text-xs text-foreground"
          >
            <ShieldAlert className="h-4 w-4 text-warning shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong>Peringatan keamanan:</strong> Jangan pernah menuliskan kata sandi, token, atau kunci API di formulir ini. Akses teknis dikumpulkan lewat jalur aman saat onboarding.
            </span>
          </div>
        )}

        {/* Step sub-header */}
        <section>
          <div className="px-5 sm:px-6 py-3.5 border-b border-border/50 bg-surface/30">
            <h2
              ref={stepHeadingRef}
              tabIndex={-1}
              className="text-sm font-semibold text-foreground focus:outline-none"
            >
              Langkah {stepDef.id}. {stepDef.title}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">{stepDef.subtitle}</p>
            {stepDef.notice && (
              <p className="text-xs text-muted-foreground mt-1.5">{stepDef.notice}</p>
            )}
          </div>

          {stepDef.id === REVIEW_STEP_ID ? (
            renderStepLReview()
          ) : (
            <div className="divide-y divide-border/50">
              {stepDef.fields.map((field) => renderField(field))}
              {stepDef.id === PROCESS_STEP_ID && renderStepDExtras()}
            </div>
          )}
        </section>

        {/* Lean footer inside card */}
        <footer className="px-5 sm:px-6 py-3.5 border-t border-border/60 flex flex-wrap items-center justify-between gap-2 bg-surface/20">
          {stepIndex > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={() => {
                const prev = DISCOVERY_STEPS[stepIndex - 1];
                if (prev) goToStep(prev.id);
              }}
              className="min-h-11 sm:min-h-9 cursor-pointer hover:translate-y-0 hover:shadow-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sebelumnya</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onCancel}
              disabled={isSubmitting}
              className="min-h-11 sm:min-h-9 cursor-pointer hover:translate-y-0 hover:shadow-none"
            >
              Keluar
            </Button>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {stepDef.id === REVIEW_STEP_ID ? (
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                isLoading={isSubmitting}
                className="min-h-11 sm:min-h-9 cursor-pointer hover:translate-y-0 hover:shadow-none"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kirim Formulir</span>
              </Button>
            ) : DISCOVERY_STEPS[stepIndex + 1]?.id === REVIEW_STEP_ID ? (
              <Button
                type="button"
                size="sm"
                disabled={isSubmitting}
                onClick={handleSkipToReview}
                className="min-h-11 sm:min-h-9 cursor-pointer hover:translate-y-0 hover:shadow-none"
              >
                <span>Tinjau &amp; Kirim</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={handleSkipToReview}
                  className="min-h-11 sm:min-h-9 cursor-pointer hover:translate-y-0 hover:shadow-none"
                >
                  Lewati ke Kirim
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => {
                    const next = DISCOVERY_STEPS[stepIndex + 1];
                    if (next) goToStep(next.id);
                  }}
                  className="min-h-11 sm:min-h-9 cursor-pointer hover:translate-y-0 hover:shadow-none"
                >
                  <span>Lanjut</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </>
            )}
          </div>
        </footer>
      </div>
    </form>
  );
}

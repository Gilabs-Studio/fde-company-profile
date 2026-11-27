import * as React from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { cn } from "@/shared/lib/cn";
import { formatDateTimeID } from "@/shared/lib/format";
import { createFeedbackSchema } from "../schemas/feedback.schema";
import type {
  CreateFeedbackPayload,
  FeedbackCategory,
  FeedbackItem,
} from "../types/feedback.types";

export interface FeedbackFormViewProps {
  onSubmit: (payload: CreateFeedbackPayload) => Promise<unknown> | void;
  isSubmitting: boolean;
  submitError?: string | null;
  myFeedbacks?: FeedbackItem[];
  isLoadingHistory?: boolean;
  isAdmin?: boolean;
}

const CATEGORY_OPTIONS: Array<{ value: FeedbackCategory; label: string }> = [
  { value: "saran", label: "Saran Fitur" },
  { value: "bug", label: "Kendala / Bug" },
  { value: "pengalaman", label: "Tampilan & Kemudahan" },
  { value: "lainnya", label: "Lainnya" },
];

const CATEGORY_LABELS: Record<string, string> = {
  saran: "Saran Fitur",
  bug: "Kendala / Bug",
  pengalaman: "Tampilan & Kemudahan",
  lainnya: "Lainnya",
};

export function FeedbackFormView({
  onSubmit,
  isSubmitting,
  submitError,
  myFeedbacks = [],
  isLoadingHistory = false,
  isAdmin = false,
}: FeedbackFormViewProps) {
  const [category, setCategory] = React.useState<FeedbackCategory>("saran");
  const [message, setMessage] = React.useState("");
  const [touchedMessage, setTouchedMessage] = React.useState(false);
  const [messageError, setMessageError] = React.useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = React.useState(false);

  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const validateMessageValue = (val: string): string | null => {
    const parsed = createFeedbackSchema.safeParse({ category, message: val });
    if (parsed.success) return null;
    const msgIssue = parsed.error.issues.find((i) => i.path[0] === "message");
    return msgIssue?.message || "Isi masukan minimal 5 karakter.";
  };

  const handleMessageChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextVal = e.target.value;
    setMessage(nextVal);
    if (isSubmitted) setIsSubmitted(false);
    if (messageError) {
      const nextErr = validateMessageValue(nextVal);
      if (!nextErr) {
        setMessageError(null);
      }
    }
  };

  const handleMessageBlur = () => {
    if (!touchedMessage && message.trim().length === 0) return;
    setTouchedMessage(true);
    setMessageError(validateMessageValue(message));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouchedMessage(true);
    const err = validateMessageValue(message);
    if (err) {
      setMessageError(err);
      textareaRef.current?.focus();
      return;
    }
    setMessageError(null);

    try {
      await onSubmit({
        category,
        message: message.trim(),
      });
      setMessage("");
      setTouchedMessage(false);
      setIsSubmitted(true);
    } catch {
      // Error surfaced via submitError prop
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto py-6 sm:py-10 space-y-6">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Kirim Masukan
          </h1>
          {isAdmin && (
            <Link
              href="/admin/feedback"
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer min-h-11 sm:min-h-8 px-1"
            >
              <span>Kotak Masukan Admin</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Sampaikan saran fitur, kendala teknis, atau pengalaman Anda selama menggunakan portal GiLabs.
        </p>
      </div>

      {isSubmitted && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl bg-success-subtle px-3.5 py-3 text-xs text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>Terima kasih, masukan Anda sudah terkirim ke tim kami.</span>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="rounded-xl bg-danger-subtle px-3.5 py-2.5 text-xs font-medium text-destructive"
        >
          {submitError}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium text-foreground">
            Kategori Masukan
          </legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_OPTIONS.map((opt) => {
              const inputId = `feedback-cat-${opt.value}`;
              const checked = category === opt.value;
              return (
                <div key={opt.value} className="relative">
                  <input
                    id={inputId}
                    type="radio"
                    name="category"
                    value={opt.value}
                    checked={checked}
                    onChange={() => setCategory(opt.value)}
                    className="sr-only peer"
                  />
                  <label
                    htmlFor={inputId}
                    className={cn(
                      "inline-flex items-center px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer select-none min-h-11 sm:min-h-9",
                      "peer-focus-visible:ring-2 peer-focus-visible:ring-focus-ring",
                      checked
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    )}
                  >
                    {opt.label}
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>

        <Field className="space-y-2">
          <FieldLabel htmlFor="feedback-message" required>
            Isi Masukan
          </FieldLabel>
          <textarea
            ref={textareaRef}
            id="feedback-message"
            name="message"
            value={message}
            onChange={handleMessageChange}
            onBlur={handleMessageBlur}
            required
            minLength={5}
            maxLength={2000}
            aria-invalid={Boolean(messageError)}
            aria-describedby="feedback-message-hint"
            placeholder="Ceritakan saran atau kendala yang Anda temukan secara singkat dan jelas..."
            className={cn(
              "feedback-textarea rounded-xl border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
              messageError ? "border-destructive" : "border-input hover:border-border-strong"
            )}
          />
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span id="feedback-message-hint">Minimal 5 karakter.</span>
            <span className="tabular-nums">{message.trim().length}/2000</span>
          </div>
          {messageError && <FieldError>{messageError}</FieldError>}
        </Field>

        <div className="flex items-center justify-end">
          <Button
            type="submit"
            variant="default"
            size="default"
            isLoading={isSubmitting}
            className="min-h-11 sm:min-h-9 w-full sm:w-auto"
          >
            Kirim Masukan
          </Button>
        </div>
      </form>

      {!isLoadingHistory && myFeedbacks.length > 0 && (
        <details className="pt-2 border-t border-border/50 group">
          <summary className="text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer py-2 select-none">
            Riwayat masukan Anda ({myFeedbacks.length})
          </summary>
          <ul className="mt-2 space-y-2.5">
            {myFeedbacks.map((item) => {
              const isRead = item.status === "read";
              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-border/60 px-3.5 py-2.5 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-foreground">
                      {CATEGORY_LABELS[item.category] || item.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-xs font-medium",
                          isRead
                            ? "bg-success-subtle text-success"
                            : "bg-secondary text-muted-foreground"
                        )}
                      >
                        {isRead ? "Dibaca Admin" : "Terkirim"}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {formatDateTimeID(item.created_at)}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground whitespace-pre-wrap break-words leading-relaxed">
                    {item.message}
                  </p>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </div>
  );
}

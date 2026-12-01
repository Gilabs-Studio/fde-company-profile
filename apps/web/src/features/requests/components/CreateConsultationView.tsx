import * as React from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  ConsultationMode,
  ConsultationQuota,
  CreateConsultationPayload,
} from "../types/request.types";

export interface CreateConsultationViewProps {
  initialProblem?: string;
  quota?: ConsultationQuota | null;
  onSubmit: (values: CreateConsultationPayload) => Promise<unknown> | void;
  onCancel: () => void;
  onSwitchToSelfService?: () => void;
  isLoading: boolean;
  errorMessage?: string | null;
}

export function CreateConsultationView({
  initialProblem = "",
  quota,
  onSubmit,
  onCancel,
  onSwitchToSelfService,
  isLoading,
  errorMessage,
}: CreateConsultationViewProps) {
  const [problem, setProblem] = React.useState(initialProblem);
  const [outcome, setOutcome] = React.useState("");
  const [targetDeadline, setTargetDeadline] = React.useState("");
  const [preferredMode, setPreferredMode] = React.useState<ConsultationMode>("written");
  const [preferredCallDate, setPreferredCallDate] = React.useState("");
  const [preferredCallStart, setPreferredCallStart] = React.useState("");
  const [preferredCallEnd, setPreferredCallEnd] = React.useState("");
  const [touched, setTouched] = React.useState<{ problem?: boolean; outcome?: boolean }>({});
  const [submitted, setSubmitted] = React.useState(false);

  const problemRef = React.useRef<HTMLTextAreaElement>(null);
  const outcomeRef = React.useRef<HTMLTextAreaElement>(null);

  const problemErr =
    (touched.problem || submitted) && problem.trim().length < 10
      ? "Ceritakan masalah usaha minimal 10 karakter."
      : null;
  const outcomeErr =
    (touched.outcome || submitted) && outcome.trim().length < 5
      ? "Tuliskan hasil yang diinginkan minimal 5 karakter."
      : null;

  const isQuotaFull = quota != null && quota.available <= 0;

  const formatCallTimeNote = () => {
    const parts: string[] = [];
    if (preferredCallDate.trim()) parts.push(preferredCallDate.trim());
    if (preferredCallStart && preferredCallEnd) {
      parts.push(`${preferredCallStart}–${preferredCallEnd} WIB`);
    } else if (preferredCallStart) {
      parts.push(`mulai ${preferredCallStart} WIB`);
    } else if (preferredCallEnd) {
      parts.push(`sampai ${preferredCallEnd} WIB`);
    }
    return parts.join(" · ");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);

    if (problem.trim().length < 10) {
      problemRef.current?.focus();
      return;
    }
    if (outcome.trim().length < 5) {
      outcomeRef.current?.focus();
      return;
    }

    await onSubmit({
      business_problem: problem.trim(),
      desired_outcome: outcome.trim(),
      target_deadline: targetDeadline.trim() || undefined,
      preferred_mode: preferredMode,
      preferred_time_note: preferredMode === "call" ? formatCallTimeNote() : "",
    });
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-5" noValidate>
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border/60">
        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-text-muted hover:text-text cursor-pointer min-h-[44px] px-2 rounded-md"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Dashboard</span>
          </Link>
          <span className="text-border" aria-hidden="true">/</span>
          <div>
            <h1 className="text-lg font-semibold text-text leading-tight">
              Ceritakan Masalahnya
            </h1>
            <p className="text-xs text-text-muted">
              Engineer kami bantu memetakan kebutuhan sebelum masuk antrean pengerjaan.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isLoading}
            className="min-h-[44px]"
          >
            Batal
          </Button>
          <Button
            type="submit"
            disabled={isLoading || isQuotaFull}
            isLoading={isLoading}
            className="min-h-[44px]"
          >
            Kirim
          </Button>
        </div>
      </header>

      {quota && (
        <div className="rounded-xl border border-border bg-surface-raised px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-muted-foreground">
            Kuota konsultasi bulan ini mengikuti kapasitas project aktif paket Anda (termasuk dalam kapasitas paket).
          </span>
          <span className="font-semibold text-foreground tabular-nums">
            Sisa {quota.available}/{quota.limit} sesi
          </span>
        </div>
      )}

      {isQuotaFull && (
        <div
          role="alert"
          className="rounded-xl border border-warning/40 bg-warning-subtle px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <span className="text-foreground">
            Kuota sesi konsultasi bulan ini sudah terpakai semua. Anda masih dapat mengirim kebutuhan lewat jalur mandiri.
          </span>
          {onSwitchToSelfService && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onSwitchToSelfService}
              className="min-h-[44px] sm:min-h-8 shrink-0"
            >
              Buat Mandiri
            </Button>
          )}
        </div>
      )}

      {errorMessage && (
        <div role="alert" className="p-3 text-xs rounded-xl bg-danger-subtle text-destructive border border-danger/30">
          {errorMessage}
        </div>
      )}

      <fieldset className="rounded-2xl border border-border bg-surface-raised p-5 space-y-4">
        <legend className="px-1 text-xs font-semibold text-foreground">
          Gambaran Masalah Usaha
        </legend>

        <div className="space-y-1.5">
          <label htmlFor="consult-problem" className="block text-xs font-medium text-foreground">
            Masalah yang sedang dihadapi <span aria-hidden="true">*</span>
          </label>
          <p id="consult-problem-hint" className="text-xs text-muted-foreground">
            Ceritakan kendala operasionalnya, bukan daftar fitur teknis.
          </p>
          <textarea
            ref={problemRef}
            id="consult-problem"
            name="business_problem"
            rows={4}
            required
            minLength={10}
            value={problem}
            onChange={(e) => setProblem(e.target.value)}
            onBlur={() => setTouched((prev) => ({ ...prev, problem: true }))}
            aria-invalid={problemErr ? "true" : "false"}
            aria-describedby={problemErr ? "consult-problem-hint consult-problem-err" : "consult-problem-hint"}
            placeholder="Contoh: Stok barang di 3 cabang sering tidak cocok dengan catatan penjualan harian..."
            disabled={isLoading}
            className="flex w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
          />
          {problemErr && (
            <p id="consult-problem-err" className="text-xs text-destructive">
              {problemErr}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="consult-outcome" className="block text-xs font-medium text-foreground">
            Hasil yang diinginkan <span aria-hidden="true">*</span>
          </label>
          <textarea
            ref={outcomeRef}
            id="consult-outcome"
            name="desired_outcome"
            rows={3}
            required
            minLength={5}
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            onBlur={() => setTouched((prev) => ({ ...prev, outcome: true }))}
            aria-invalid={outcomeErr ? "true" : "false"}
            aria-describedby={outcomeErr ? "consult-outcome-err" : undefined}
            placeholder="Contoh: Setiap cabang langsung memotong stok pusat dan pemilik bisa cek laporan sore hari."
            disabled={isLoading}
            className="flex w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
          />
          {outcomeErr && (
            <p id="consult-outcome-err" className="text-xs text-destructive">
              {outcomeErr}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="consult-deadline" className="block text-xs font-medium text-foreground">
            Tenggat target (opsional)
          </label>
          <Input
            id="consult-deadline"
            name="target_deadline"
            type="date"
            value={targetDeadline}
            onChange={(e) => setTargetDeadline(e.target.value)}
            disabled={isLoading}
            className="min-h-11 sm:min-h-10 cursor-pointer"
          />
        </div>
      </fieldset>

      <fieldset className="rounded-2xl border border-border bg-surface-raised p-5 space-y-3">
        <legend className="px-1 text-xs font-semibold text-foreground">
          Cara Diskusi yang Diinginkan
        </legend>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="flex items-start gap-2.5 rounded-xl border border-border bg-surface p-3 cursor-pointer">
            <input
              type="radio"
              name="preferred_mode"
              value="written"
              checked={preferredMode === "written"}
              onChange={() => setPreferredMode("written")}
              className="mt-0.5 accent-primary cursor-pointer"
            />
            <span className="space-y-0.5 text-xs">
              <span className="block font-semibold text-foreground">Balasan Tertulis</span>
              <span className="block text-muted-foreground">
                Engineer langsung menyusun brief & perkiraan di portal.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 rounded-xl border border-border bg-surface p-3 cursor-pointer">
            <input
              type="radio"
              name="preferred_mode"
              value="call"
              checked={preferredMode === "call"}
              onChange={() => setPreferredMode("call")}
              className="mt-0.5 accent-primary cursor-pointer"
            />
            <span className="space-y-0.5 text-xs">
              <span className="block font-semibold text-foreground">Jadwalkan Bicara</span>
              <span className="block text-muted-foreground">
                Diskusi singkat via panggilan lalu hasil dicatat di portal.
              </span>
            </span>
          </label>
        </div>

        {preferredMode === "call" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            <div className="space-y-1">
              <label htmlFor="consult-call-date" className="block text-xs font-medium text-foreground">
                Tanggal luang
              </label>
              <Input
                id="consult-call-date"
                name="preferred_call_date"
                type="date"
                value={preferredCallDate}
                onChange={(e) => setPreferredCallDate(e.target.value)}
                disabled={isLoading}
                className="min-h-11 sm:min-h-10 cursor-pointer"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="consult-call-start" className="block text-xs font-medium text-foreground">
                Jam mulai (WIB)
              </label>
              <Input
                id="consult-call-start"
                name="preferred_call_start"
                type="time"
                value={preferredCallStart}
                onChange={(e) => setPreferredCallStart(e.target.value)}
                disabled={isLoading}
                className="min-h-11 sm:min-h-10 cursor-pointer"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="consult-call-end" className="block text-xs font-medium text-foreground">
                Jam selesai (WIB)
              </label>
              <Input
                id="consult-call-end"
                name="preferred_call_end"
                type="time"
                value={preferredCallEnd}
                onChange={(e) => setPreferredCallEnd(e.target.value)}
                disabled={isLoading}
                className="min-h-11 sm:min-h-10 cursor-pointer"
              />
            </div>
          </div>
        )}
      </fieldset>
    </form>
  );
}

import * as React from "react";
import { Eye, Trash2 } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/shared/lib/cn";
import type { ConsultationItem } from "../types/request.types";

export interface ClientConsultationsSectionProps {
  consultations: ConsultationItem[];
  onApproveBrief: (id: string) => Promise<unknown> | void;
  onReviseBrief: (id: string, note: string) => Promise<unknown> | void;
  onCancelConsultation: (id: string) => Promise<unknown> | void;
  isApproving?: boolean;
  isRevising?: boolean;
  isCancelling?: boolean;
  errorMessage?: string | null;
}

const STATUS_META: Record<string, { label: string; className: string }> = {
  draft: { label: "Draf", className: "bg-secondary text-muted-foreground" },
  requested: { label: "Terkirim", className: "bg-info-subtle text-info" },
  submitted: { label: "Terkirim", className: "bg-info-subtle text-info" },
  needs_clarification: { label: "Perlu Klarifikasi", className: "bg-warning-subtle text-warning" },
  scheduled: { label: "Diproses", className: "bg-info-subtle text-info" },
  brief_ready: { label: "Brief Siap", className: "bg-success-subtle text-success" },
  converted: { label: "Jadi Project", className: "bg-secondary text-foreground" },
  cancelled: { label: "Dibatalkan", className: "bg-secondary text-muted-foreground" },
};

function renderNoteWithLinks(text: string): React.ReactNode {
  const parts = text.split(/(https?:\/\/[^\s]+)/gi);
  return parts.map((part, idx) => {
    if (/^https?:\/\/[^\s]+$/i.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-info underline underline-offset-2 break-all hover:opacity-80 cursor-pointer"
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function ClientConsultationsSection({
  consultations,
  onApproveBrief,
  onReviseBrief,
  onCancelConsultation,
  isApproving = false,
  isRevising = false,
  isCancelling = false,
  errorMessage,
}: ClientConsultationsSectionProps) {
  const [selectedBrief, setSelectedBrief] = React.useState<ConsultationItem | null>(null);
  const [isRevisionMode, setIsRevisionMode] = React.useState(false);
  const [revisionNote, setRevisionNote] = React.useState("");
  const [revisionErr, setRevisionErr] = React.useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = React.useState<ConsultationItem | null>(null);

  const visibleItems = React.useMemo(
    () => consultations.filter((c) => c.status !== "converted" && c.status !== "cancelled"),
    [consultations]
  );

  if (visibleItems.length === 0) {
    return null;
  }

  const handleOpenBrief = (item: ConsultationItem) => {
    setSelectedBrief(item);
    setIsRevisionMode(false);
    setRevisionNote("");
    setRevisionErr(null);
  };

  const handleConfirmApprove = async () => {
    if (!selectedBrief) return;
    await onApproveBrief(selectedBrief.id);
    setSelectedBrief(null);
  };

  const handleSubmitRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBrief) return;
    const trimmed = revisionNote.trim();
    if (trimmed.length < 3) {
      setRevisionErr("Tuliskan bagian yang perlu disesuaikan (min 3 karakter).");
      return;
    }
    await onReviseBrief(selectedBrief.id, trimmed);
    setSelectedBrief(null);
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    await onCancelConsultation(cancelTarget.id);
    setCancelTarget(null);
  };

  return (
    <section className="space-y-2" aria-labelledby="client-consultations-heading">
      <div className="flex items-center justify-between gap-2">
        <h2 id="client-consultations-heading" className="text-sm font-semibold text-foreground">
          Sesi Konsultasi
        </h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {visibleItems.length} aktif
        </span>
      </div>

      <ul className="rounded-2xl border border-border bg-card divide-y divide-border/60 overflow-hidden">
        {visibleItems.map((item) => {
          const meta = STATUS_META[item.status] ?? STATUS_META.submitted;
          const displayTitle =
            item.brief_title ||
            item.discovery_answers?.business_name ||
            item.business_problem ||
            "Draf Formulir Konsultasi";
          return (
            <li
              key={item.id}
              className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono text-muted-foreground">
                    {item.formatted_number || "CON"}
                  </span>
                  <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold", meta.className)}>
                    {meta.label}
                  </span>
                </div>
                <p className="text-sm font-medium text-foreground truncate">
                  {displayTitle}
                </p>
                {item.status === "needs_clarification" && (
                  <p className="text-xs text-warning">
                    Ada pertanyaan tertulis dari tim untuk dilengkapi.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-1.5 shrink-0">
                {item.status === "draft" && (
                  <Link
                    href={`/consultations/${item.id}`}
                    className="inline-flex items-center px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary-hover cursor-pointer min-h-[44px] sm:min-h-8"
                  >
                    Lanjutkan
                  </Link>
                )}
                {item.status === "needs_clarification" && (
                  <Link
                    href={`/consultations/${item.id}`}
                    className="inline-flex items-center px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary-hover cursor-pointer min-h-[44px] sm:min-h-8"
                  >
                    Jawab
                  </Link>
                )}
                {(item.status === "submitted" || item.status === "requested" || item.status === "scheduled") && (
                  <Link
                    href={`/consultations/${item.id}`}
                    className="inline-flex items-center px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs font-medium hover:bg-secondary-hover cursor-pointer min-h-[44px] sm:min-h-8"
                  >
                    Lihat
                  </Link>
                )}
                {item.status === "brief_ready" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="default"
                    onClick={() => handleOpenBrief(item)}
                    className="min-h-[44px] sm:min-h-8"
                  >
                    <Eye className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                    <span>Lihat Brief</span>
                  </Button>
                )}
                {item.converted_request_id && (
                  <Link
                    href={`/workspace?request=${item.converted_request_id}`}
                    className="px-3 py-1.5 rounded-lg bg-secondary text-xs font-medium text-foreground hover:bg-secondary-hover cursor-pointer"
                  >
                    Buka Project
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setCancelTarget(item)}
                  aria-label={`Batalkan konsultasi ${item.formatted_number || ""}`}
                  title="Batalkan konsultasi"
                  className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive hover:bg-danger-subtle transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <Modal
        isOpen={Boolean(selectedBrief)}
        onClose={() => setSelectedBrief(null)}
        preventCloseWhenDirty={isRevisionMode && revisionNote.trim().length > 0}
        title={selectedBrief?.brief_title || "Ringkasan Brief"}
        description="Tinjau ringkasan & perkiraan awal sebelum masuk ke antrean project."
      >
        {selectedBrief && (
          <div className="space-y-4 text-xs">
            {errorMessage && (
              <p role="alert" className="text-destructive">
                {errorMessage}
              </p>
            )}

            <div className="rounded-xl border border-warning/30 bg-warning-subtle px-3 py-2 flex items-center justify-between gap-2">
              <span className="font-medium text-foreground">Perkiraan Awal</span>
              <span className="font-semibold text-foreground">
                {selectedBrief.preliminary_estimate} (hipotesis, belum final)
              </span>
            </div>

            {selectedBrief.scheduled_note && (
              <div className="rounded-xl border border-info/30 bg-info-subtle px-3 py-2.5 space-y-1">
                <div className="font-semibold text-foreground">Catatan Tim</div>
                <p className="text-foreground/90 leading-relaxed whitespace-pre-wrap break-words">
                  {renderNoteWithLinks(selectedBrief.scheduled_note)}
                </p>
              </div>
            )}

            <div className="space-y-1">
              <div className="font-semibold text-foreground">Ringkasan Solusi</div>
              <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {selectedBrief.brief_summary}
              </p>
            </div>

            {(selectedBrief.open_decisions || selectedBrief.acceptance_criteria) && (
              <div className="space-y-1">
                <div className="font-semibold text-foreground">Catatan &amp; Asumsi</div>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {[selectedBrief.open_decisions, selectedBrief.acceptance_criteria]
                    .filter(Boolean)
                    .join("\n")}
                </p>
              </div>
            )}

            {(selectedBrief.proposed_roadmap?.length ?? 0) > 0 && (
              <div className="space-y-1.5">
                <div className="font-semibold text-foreground">
                  Rincian Fitur ({selectedBrief.proposed_roadmap?.length})
                </div>
                <ol className="space-y-1">
                  {selectedBrief.proposed_roadmap?.map((feat, idx) => (
                    <li
                      key={feat.id || idx}
                      className="rounded-lg border border-border/60 bg-surface-raised px-2.5 py-2"
                    >
                      <div className="font-medium text-foreground">
                        {idx + 1}. {feat.title}
                      </div>
                      {feat.description && (
                        <p className="text-muted-foreground mt-0.5">{feat.description}</p>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {isRevisionMode ? (
              <form onSubmit={handleSubmitRevision} className="space-y-2.5 pt-2 border-t border-border/50">
                <label htmlFor="brief-revision-note" className="block font-medium text-foreground">
                  Catatan penyesuaian brief
                </label>
                <textarea
                  id="brief-revision-note"
                  rows={3}
                  autoFocus
                  value={revisionNote}
                  onChange={(e) => {
                    setRevisionNote(e.target.value);
                    if (revisionErr) setRevisionErr(null);
                  }}
                  placeholder="Bagian mana yang perlu disesuaikan..."
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
                />
                {revisionErr && <p className="text-destructive">{revisionErr}</p>}
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsRevisionMode(false)}
                    className="min-h-[44px] sm:min-h-8"
                  >
                    Batal
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    isLoading={isRevising}
                    className="min-h-[44px] sm:min-h-8"
                  >
                    Kirim Revisi
                  </Button>
                </div>
              </form>
            ) : (
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsRevisionMode(true)}
                  disabled={isApproving}
                  className="min-h-[44px] sm:min-h-9"
                >
                  Minta Revisi
                </Button>
                <Button
                  type="button"
                  size="sm"
                  isLoading={isApproving}
                  onClick={() => void handleConfirmApprove()}
                  className="min-h-[44px] sm:min-h-9"
                >
                  Setujui Brief
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Batalkan Konsultasi?"
        description={
          cancelTarget?.quota_consumed
            ? "Sesi sudah diproses tim, sehingga pembatalan tidak mengembalikan kuota sesi bulan ini."
            : "Sesi belum dijadwalkan, pembatalan akan mengembalikan kuota sesi bulan ini."
        }
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            autoFocus
            onClick={() => setCancelTarget(null)}
            className="min-h-[44px] sm:min-h-9"
          >
            Kembali
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            isLoading={isCancelling}
            onClick={() => void handleConfirmCancel()}
            className="min-h-[44px] sm:min-h-9"
          >
            Batalkan
          </Button>
        </div>
      </Modal>
    </section>
  );
}

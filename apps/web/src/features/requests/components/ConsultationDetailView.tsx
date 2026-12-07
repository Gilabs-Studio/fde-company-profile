import * as React from "react";
import {
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  FileText,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/shared/lib/cn";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import type {
  AnswerClarificationPayload,
  ConsultationItem,
  DiscoveryAttachment,
  RequestClarificationPayload,
  RequestKind,
  RoadmapItem,
  SubmitBriefPayload,
} from "../types/request.types";
import {
  extractAllDiscoveryAttachments,
  extractDiscoverySummarySections,
} from "../utils/discoverySchema";

export type ConsultationStreamStatus = "connecting" | "connected" | "reconnecting";

export interface ConsultationDetailViewProps {
  consultation: ConsultationItem;
  isStaff?: boolean;
  streamStatus?: ConsultationStreamStatus;
  isAnsweringClarification?: boolean;
  isApprovingBrief?: boolean;
  isRevisingBrief?: boolean;
  isMutatingStaff?: boolean;
  errorMessage?: string | null;
  onAnswerClarification?: (payload: AnswerClarificationPayload) => Promise<unknown> | void;
  onApproveBrief?: () => Promise<unknown> | void;
  onReviseBrief?: (note: string) => Promise<unknown> | void;
  onRequestClarification?: (payload: RequestClarificationPayload) => Promise<unknown> | void;
  onSubmitBrief?: (payload: SubmitBriefPayload) => Promise<unknown> | void;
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

function isImageAttachment(att: DiscoveryAttachment): boolean {
  if (att.mime_type?.startsWith("image/")) return true;
  return /\.(png|jpe?g|webp)$/i.test(att.original_name);
}

function getAssetContentUrl(assetId: string, isStaff: boolean): string {
  return isStaff
    ? `/api/v1/staff/assets/${assetId}/content`
    : `/api/v1/assets/${assetId}/content`;
}

function formatAttachmentBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

const URL_TOKEN_REGEX = /(https?:\/\/[^\s,<>()]+|www\.[^\s,<>()]+)/gi;

function renderTextWithLinks(text: string): React.ReactNode {
  const parts = text.split(URL_TOKEN_REGEX);
  if (parts.length === 1) return text;
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^(https?:\/\/|www\.)/i.test(part)) {
      const trimmed = part.replace(/[.;!?]+$/, "");
      const trailing = part.slice(trimmed.length);
      const href = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      return (
        <React.Fragment key={idx}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link hover:underline break-all cursor-pointer"
          >
            {trimmed}
          </a>
          {trailing}
        </React.Fragment>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const STREAM_STATUS_META: Record<
  ConsultationStreamStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  connected: {
    label: "Live",
    badgeClass: "bg-success-subtle text-success",
    dotClass: "bg-success",
  },
  reconnecting: {
    label: "Menyambung ulang...",
    badgeClass: "bg-warning-subtle text-warning",
    dotClass: "bg-warning",
  },
  connecting: {
    label: "Menyambungkan...",
    badgeClass: "bg-secondary text-muted-foreground",
    dotClass: "bg-muted-foreground",
  },
};

export function ConsultationDetailView({
  consultation,
  isStaff = false,
  streamStatus,
  isAnsweringClarification = false,
  isApprovingBrief = false,
  isRevisingBrief = false,
  isMutatingStaff = false,
  errorMessage,
  onAnswerClarification,
  onApproveBrief,
  onReviseBrief,
  onRequestClarification,
  onSubmitBrief,
}: ConsultationDetailViewProps) {
  const rounds = consultation.clarification_rounds ?? [];
  const activeRound =
    consultation.status === "needs_clarification" && rounds.length > 0
      ? rounds[rounds.length - 1]
      : null;

  // Client state
  const [answersMap, setAnswersMap] = React.useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    if (activeRound) {
      for (const q of activeRound.questions) {
        initial[q.id] = q.answer ?? "";
      }
    }
    return initial;
  });
  const [clarifyErr, setClarifyErr] = React.useState<string | null>(null);
  const [isRevisionMode, setIsRevisionMode] = React.useState(false);
  const [revisionNote, setRevisionNote] = React.useState("");
  const [revisionErr, setRevisionErr] = React.useState<string | null>(null);
  const [brokenAssetIds, setBrokenAssetIds] = React.useState<Record<string, boolean>>({});
  const [liveNotice, setLiveNotice] = React.useState<string | null>(null);

  const totalRounds = rounds.length;
  const answeredRounds = rounds.filter(
    (r) =>
      Boolean(r.answered_at) ||
      (r.questions.length > 0 && r.questions.every((q) => Boolean(q.answer?.trim())))
  ).length;
  const prevClarificationSigRef = React.useRef({
    rounds: totalRounds,
    answered: answeredRounds,
  });

  // Sync newly arrived clarification rounds from realtime SSE updates without clobbering user drafts
  React.useEffect(() => {
    if (!activeRound) return;
    setAnswersMap((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const q of activeRound.questions) {
        if (next[q.id] === undefined) {
          next[q.id] = q.answer ?? "";
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [activeRound]);

  React.useEffect(() => {
    setClarifyErr(null);
  }, [activeRound?.round]);

  React.useEffect(() => {
    const prev = prevClarificationSigRef.current;
    if (!isStaff && totalRounds > prev.rounds) {
      setLiveNotice(`Pertanyaan klarifikasi Putaran ${totalRounds} baru masuk.`);
    } else if (isStaff && answeredRounds > prev.answered) {
      setLiveNotice(`Jawaban klarifikasi Putaran ${totalRounds} baru masuk.`);
    }
    prevClarificationSigRef.current = { rounds: totalRounds, answered: answeredRounds };

    if (consultation.status !== "needs_clarification") {
      setStaffSuccessMsg((prevMsg) =>
        prevMsg === "Pertanyaan klarifikasi terkirim ke klien." ? null : prevMsg
      );
    }
  }, [answeredRounds, consultation.status, isStaff, totalRounds]);

  // Staff response panel state
  const canClarify = Boolean(onRequestClarification) && rounds.length < 2;
  const [staffTab, setStaffTab] = React.useState<"brief" | "clarify">("brief");
  const [briefTitle, setBriefTitle] = React.useState(consultation.brief_title || "");
  const [briefSummary, setBriefSummary] = React.useState(consultation.brief_summary || "");
  const [notesAndAssumptions, setNotesAndAssumptions] = React.useState(
    consultation.open_decisions || ""
  );
  const [est, setEst] = React.useState(consultation.preliminary_estimate || "");
  const [proposedItems, setProposedItems] = React.useState<RoadmapItem[]>(() =>
    consultation.proposed_roadmap && consultation.proposed_roadmap.length > 0
      ? consultation.proposed_roadmap
      : [{ id: `p-${Date.now()}`, title: "", kind: "feature", priority_order: 1, done: false }]
  );
  const [clarifyDrafts, setClarifyDrafts] = React.useState<
    Array<{ step_key: string; question: string; reason: string }>
  >([{ step_key: "", question: "", reason: "" }]);
  const [staffErr, setStaffErr] = React.useState<string | null>(null);
  const [staffSuccessMsg, setStaffSuccessMsg] = React.useState<string | null>(null);

  const meta = STATUS_META[consultation.status] ?? STATUS_META.submitted;
  const businessName =
    consultation.discovery_answers?.business_name ||
    consultation.brief_title ||
    consultation.business_problem;
  const sections = React.useMemo(
    () =>
      extractDiscoverySummarySections(consultation.discovery_answers, {
        includeEmpty: true,
        emptyPlaceholder: "-",
      }),
    [consultation.discovery_answers]
  );
  const attachments = React.useMemo(
    () => extractAllDiscoveryAttachments(consultation.discovery_answers),
    [consultation.discovery_answers]
  );

  const handleClarifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRound || !onAnswerClarification) return;
    const missing = activeRound.questions.find((q) => !(answersMap[q.id] ?? "").trim());
    if (missing) {
      setClarifyErr("Semua pertanyaan klarifikasi wajib dijawab sebelum mengirim.");
      document.getElementById(`clarify-${missing.id}`)?.focus();
      return;
    }
    setClarifyErr(null);
    setLiveNotice(null);
    const cleaned: Record<string, string> = {};
    for (const q of activeRound.questions) {
      cleaned[q.id] = (answersMap[q.id] ?? "").trim();
    }
    await onAnswerClarification({ answers: cleaned });
  };

  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onReviseBrief) return;
    const trimmed = revisionNote.trim();
    if (trimmed.length < 3) {
      setRevisionErr("Tuliskan bagian yang perlu disesuaikan (min 3 karakter).");
      return;
    }
    setRevisionErr(null);
    await onReviseBrief(trimmed);
    setIsRevisionMode(false);
  };

  const handleStaffSaveBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSubmitBrief) return;
    if (briefTitle.trim().length < 3 || briefSummary.trim().length < 10 || est.trim().length < 2) {
      setStaffErr("Isi judul project (min 3), ringkasan solusi (min 10), dan perkiraan awal.");
      return;
    }
    setStaffErr(null);
    setStaffSuccessMsg(null);
    setLiveNotice(null);
    const cleaned = proposedItems
      .filter((it) => it.title.trim().length >= 2)
      .map((it, idx) => ({ ...it, priority_order: idx + 1, done: false }));
    await onSubmitBrief({
      brief_title: briefTitle.trim(),
      brief_summary: briefSummary.trim(),
      open_decisions: notesAndAssumptions.trim(),
      acceptance_criteria: "",
      preliminary_estimate: est.trim(),
      proposed_roadmap: cleaned,
    });
    setStaffSuccessMsg("Brief berhasil dikirim ke klien.");
  };

  const handleStaffSendClarify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onRequestClarification) return;
    const valid = clarifyDrafts
      .map((q) => ({
        step_key: q.step_key.trim() || undefined,
        question: q.question.trim(),
        reason: q.reason.trim(),
      }))
      .filter((q) => q.question.length >= 3 && q.reason.length >= 3);
    if (valid.length === 0) {
      setStaffErr("Isi minimal 1 pertanyaan dan alasannya (min 3 karakter).");
      return;
    }
    setStaffErr(null);
    setStaffSuccessMsg(null);
    setLiveNotice(null);
    await onRequestClarification({ questions: valid.slice(0, 5) });
    setClarifyDrafts([{ step_key: "", question: "", reason: "" }]);
    setStaffSuccessMsg("Pertanyaan klarifikasi terkirim ke klien.");
  };

  const renderAttachmentsCard = () => {
    if (attachments.length === 0) return null;
    return (
      <section className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border/60 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">
            Lampiran &amp; Pratinjau Berkas
          </h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            {attachments.length} berkas
          </span>
        </div>
        <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {attachments.map(({ groupLabel, attachment }, idx) => {
            const contentUrl = getAssetContentUrl(attachment.asset_id, isStaff);
            const downloadUrl = `${contentUrl}?download=1`;
            const isImg = isImageAttachment(attachment);
            const isExpired =
              Boolean(attachment.expires_at) && Date.parse(attachment.expires_at!) <= Date.now();
            const isMissingOrExpired = Boolean(brokenAssetIds[attachment.asset_id]) || isExpired;
            const sizeLabel = formatAttachmentBytes(attachment.size_bytes);
            const metaText = [attachment.mime_type, sizeLabel].filter(Boolean).join(" · ");

            return (
              <div
                key={`${attachment.asset_id}-${idx}`}
                className="rounded-xl border border-border bg-surface overflow-hidden flex flex-col"
              >
                <a
                  href={contentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Pratinjau ${attachment.original_name}`}
                  className="block relative h-32 bg-surface-raised border-b border-border/60 overflow-hidden group cursor-pointer"
                >
                  {isImg && !isMissingOrExpired ? (
                    <ProgressiveImage
                      src={contentUrl}
                      alt={attachment.original_name}
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setBrokenAssetIds((prev) => ({ ...prev, [attachment.asset_id]: true }))
                      }
                      wrapperClassName="h-full w-full"
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : isMissingOrExpired ? (
                    <div className="h-full w-full flex flex-col items-center justify-center gap-1 text-muted-foreground px-3 text-center">
                      <FileText className="h-6 w-6 opacity-60" aria-hidden="true" />
                      <span className="text-xs font-medium">
                        {isExpired ? "File kedaluwarsa · catatan tersimpan" : "File fisik tidak tersedia"}
                      </span>
                    </div>
                  ) : (
                    <div className="h-full w-full flex flex-col items-center justify-center gap-1.5 text-muted-foreground">
                      <FileText className="h-7 w-7" aria-hidden="true" />
                      <span className="text-xs font-medium">Dokumen PDF</span>
                    </div>
                  )}
                </a>
                <div className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-xs font-medium text-foreground truncate">
                      {attachment.original_name}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {groupLabel}
                      {metaText ? ` · ${metaText}` : ""}
                    </div>
                    {isMissingOrExpired && (
                      <div className="text-xs text-warning truncate">
                        Berkas tercatat · file fisik tidak tersedia
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <a
                      href={contentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Pratinjau ${attachment.original_name}`}
                      className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <a
                      href={downloadUrl}
                      download={attachment.original_name}
                      aria-label={`Unduh ${attachment.original_name}`}
                      className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  const renderDiscoveryAnswersContent = () => (
    <div className="divide-y divide-border/50">
      {sections.length > 0 ? (
        sections.map(
          (sec) =>
            sec.entries.length > 0 && (
              <div key={sec.stepId} className="px-5 py-4 space-y-2.5">
                <h3 className="text-xs font-semibold text-foreground">{sec.title}</h3>
                <dl className="space-y-2 text-xs">
                  {sec.entries.map((entry) => (
                    <div key={entry.label} className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                      <dt className="sm:col-span-5 text-muted-foreground">{entry.label}</dt>
                      <dd
                        className={cn(
                          "sm:col-span-7 whitespace-pre-wrap break-words",
                          entry.value === "-" ? "text-muted-foreground" : "text-foreground"
                        )}
                      >
                        {entry.value === "-" ? "-" : renderTextWithLinks(entry.value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )
        )
      ) : (
        <div className="p-5 text-xs space-y-2">
          <div>
            <span className="font-semibold text-foreground">Masalah: </span>
            <span className="text-muted-foreground">{consultation.business_problem}</span>
          </div>
          <div>
            <span className="font-semibold text-foreground">Hasil diharapkan: </span>
            <span className="text-muted-foreground">{consultation.desired_outcome}</span>
          </div>
        </div>
      )}
    </div>
  );

  const renderClarificationHistory = () => {
    if (rounds.length === 0) return null;
    return (
      <section className="rounded-2xl border border-border bg-card overflow-hidden text-xs">
        <div className="px-5 py-3.5 border-b border-border/60">
          <h2 className="text-sm font-semibold text-foreground">
            Riwayat Klarifikasi Tertulis ({rounds.length}/2)
          </h2>
        </div>
        <div className="p-5 space-y-3">
          {rounds.map((r) => (
            <div
              key={r.round}
              className="rounded-xl border border-border/60 bg-surface p-3.5 space-y-2"
            >
              <div className="font-semibold text-foreground">
                Putaran {r.round} · {r.asked_by_name}
              </div>
              <ul className="space-y-2">
                {r.questions.map((q) => (
                  <li key={q.id} className="space-y-0.5">
                    <div className="font-medium text-foreground">{q.question}</div>
                    <div className="text-muted-foreground">Alasan: {q.reason}</div>
                    <div className="text-foreground/90">
                      Jawaban:{" "}
                      {q.answer ? q.answer : <span className="text-warning">Menunggu jawaban</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderBriefSummaryCard = () => {
    if (!consultation.brief_title) return null;
    return (
      <section className="rounded-2xl border border-border bg-card p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs text-muted-foreground">Brief Resmi Proyek</span>
            <h2 className="text-base font-semibold text-foreground">
              {consultation.brief_title}
            </h2>
          </div>
          {consultation.preliminary_estimate && (
            <span className="px-2.5 py-1 rounded-full bg-warning-subtle text-warning font-semibold">
              Perkiraan awal: {consultation.preliminary_estimate} (hipotesis)
            </span>
          )}
        </div>

        <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
          {consultation.brief_summary}
        </p>

        {(consultation.open_decisions || consultation.acceptance_criteria) && (
          <div className="rounded-xl border border-border/60 bg-surface-raised p-3 space-y-1">
            <div className="font-semibold text-foreground">Catatan &amp; Asumsi</div>
            <p className="text-muted-foreground whitespace-pre-wrap">
              {[consultation.open_decisions, consultation.acceptance_criteria]
                .filter(Boolean)
                .join("\n")}
            </p>
          </div>
        )}

        {(consultation.proposed_roadmap?.length ?? 0) > 0 && (
          <div className="space-y-1.5">
            <div className="font-semibold text-foreground">
              Rincian Fitur ({consultation.proposed_roadmap?.length})
            </div>
            <ol className="space-y-1">
              {consultation.proposed_roadmap?.map((feat, idx) => (
                <li
                  key={feat.id || idx}
                  className="rounded-lg border border-border/60 bg-surface-raised px-3 py-2"
                >
                  <span className="font-medium text-foreground">
                    {idx + 1}. {feat.title}
                  </span>
                  {feat.description && (
                    <p className="text-muted-foreground mt-0.5">{feat.description}</p>
                  )}
                </li>
              ))}
            </ol>
          </div>
        )}

        {!isStaff &&
          consultation.status === "brief_ready" &&
          (isRevisionMode ? (
            <form
              onSubmit={handleRevisionSubmit}
              className="space-y-2.5 pt-2 border-t border-border/60"
            >
              <label htmlFor="detail-revision-note" className="block font-medium text-foreground">
                Catatan penyesuaian brief
              </label>
              <textarea
                id="detail-revision-note"
                rows={3}
                value={revisionNote}
                onChange={(e) => setRevisionNote(e.target.value)}
                placeholder="Bagian mana yang perlu disesuaikan..."
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground resize-y"
              />
              {revisionErr && <p className="text-destructive">{revisionErr}</p>}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsRevisionMode(false)}
                  className="min-h-[44px] sm:min-h-8 cursor-pointer"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  isLoading={isRevisingBrief}
                  className="min-h-[44px] sm:min-h-8 cursor-pointer"
                >
                  Kirim Revisi
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
              {onReviseBrief && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsRevisionMode(true)}
                  disabled={isApprovingBrief}
                  className="min-h-[44px] sm:min-h-9 cursor-pointer"
                >
                  Minta Revisi
                </Button>
              )}
              {onApproveBrief && (
                <Button
                  type="button"
                  size="sm"
                  isLoading={isApprovingBrief}
                  onClick={() => void onApproveBrief()}
                  className="min-h-[44px] sm:min-h-9 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                  <span>Setujui Brief</span>
                </Button>
              )}
            </div>
          ))}
      </section>
    );
  };

  const renderLiveNoticeBanner = () => {
    if (!liveNotice) return null;
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-info/30 bg-info-subtle px-4 py-2.5 text-xs text-info font-medium"
      >
        {liveNotice}
      </div>
    );
  };

  const renderStaffResponsePanel = () => {
    const canEdit =
      consultation.status !== "converted" &&
      consultation.status !== "cancelled" &&
      Boolean(onSubmitBrief);

    return (
      <div className="space-y-4">
        {renderLiveNoticeBanner()}
        {renderClarificationHistory()}

        {consultation.client_revision_note && (
          <div
            role="note"
            className="rounded-xl border border-warning/40 bg-warning-subtle px-4 py-3 text-xs space-y-1"
          >
            <div className="font-semibold text-warning">Catatan Revisi dari Klien</div>
            <p className="text-foreground whitespace-pre-wrap">
              {consultation.client_revision_note}
            </p>
          </div>
        )}

        {canEdit ? (
          <section className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/60 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Tanggapan Tim Dev</h2>
                <p className="text-xs text-muted-foreground">
                  Susun brief proyek atau kirim pertanyaan klarifikasi tertulis.
                </p>
              </div>
            </div>

            <div className="px-5 pt-4 pb-5 space-y-4 text-xs">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setStaffTab("brief");
                    setStaffErr(null);
                  }}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer min-h-8",
                    staffTab === "brief"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-muted-foreground hover:text-foreground"
                  )}
                >
                  Susun Brief
                </button>
                {canClarify && (
                  <button
                    type="button"
                    onClick={() => {
                      setStaffTab("clarify");
                      setStaffErr(null);
                    }}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer min-h-8",
                      staffTab === "clarify"
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-surface text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Tanya Klarifikasi ({rounds.length}/2)
                  </button>
                )}
              </div>

              {staffErr && (
                <p role="alert" className="text-xs text-destructive font-medium">
                  {staffErr}
                </p>
              )}

              {staffSuccessMsg && (
                <p role="status" className="text-xs text-success font-medium">
                  {staffSuccessMsg}
                </p>
              )}

              {staffTab === "clarify" && canClarify ? (
                <form onSubmit={handleStaffSendClarify} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-foreground">
                      Pertanyaan Tertulis untuk Klien (Maks 5)
                    </span>
                    {clarifyDrafts.length < 5 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setClarifyDrafts((prev) => [
                            ...prev,
                            { step_key: "", question: "", reason: "" },
                          ])
                        }
                        className="min-h-8 cursor-pointer"
                      >
                        <Plus className="h-3 w-3 mr-1" aria-hidden="true" />
                        <span>Pertanyaan</span>
                      </Button>
                    )}
                  </div>

                  {clarifyDrafts.map((qItem, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-border/60 bg-surface p-3 space-y-2"
                    >
                      <div className="flex items-center gap-1.5">
                        <Input
                          aria-label={`Pertanyaan klarifikasi ${idx + 1}`}
                          placeholder={`Pertanyaan ${idx + 1}...`}
                          value={qItem.question}
                          onChange={(e) => {
                            const val = e.target.value;
                            setClarifyDrafts((prev) =>
                              prev.map((q, i) => (i === idx ? { ...q, question: val } : q))
                            );
                          }}
                          className="flex-1"
                        />
                        <Input
                          aria-label={`Bagian terkait ${idx + 1}`}
                          placeholder="Bagian (D)"
                          value={qItem.step_key}
                          onChange={(e) => {
                            const val = e.target.value;
                            setClarifyDrafts((prev) =>
                              prev.map((q, i) => (i === idx ? { ...q, step_key: val } : q))
                            );
                          }}
                          className="w-24"
                        />
                        {clarifyDrafts.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Hapus pertanyaan ${idx + 1}`}
                            onClick={() =>
                              setClarifyDrafts((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="h-9 w-9 flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      <Input
                        aria-label={`Alasan ditanyakan ${idx + 1}`}
                        placeholder="Alasan ditanyakan (mis. untuk menentukan jenis integrasi)"
                        value={qItem.reason}
                        onChange={(e) => {
                          const val = e.target.value;
                          setClarifyDrafts((prev) =>
                            prev.map((q, i) => (i === idx ? { ...q, reason: val } : q))
                          );
                        }}
                      />
                    </div>
                  ))}

                  <div className="flex justify-end pt-1">
                    <Button
                      type="submit"
                      size="sm"
                      isLoading={isMutatingStaff}
                      className="min-h-[44px] sm:min-h-9 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                      <span>Kirim Klarifikasi</span>
                    </Button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleStaffSaveBrief} className="space-y-3">
                  <div className="space-y-1.5">
                    <label htmlFor="staff-brief-title" className="block font-medium text-foreground">
                      Judul Project Brief
                    </label>
                    <Input
                      id="staff-brief-title"
                      aria-label="Judul project brief"
                      placeholder="Judul project..."
                      value={briefTitle}
                      onChange={(e) => setBriefTitle(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="staff-brief-est" className="block font-medium text-foreground">
                      Perkiraan Awal (Hipotesis)
                    </label>
                    <Input
                      id="staff-brief-est"
                      aria-label="Perkiraan awal"
                      placeholder="Perkiraan awal (mis. 3 minggu)"
                      value={est}
                      onChange={(e) => setEst(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="staff-brief-summary" className="block font-medium text-foreground">
                      Ringkasan Solusi
                    </label>
                    <textarea
                      id="staff-brief-summary"
                      rows={4}
                      aria-label="Ringkasan brief"
                      placeholder="Ringkasan masalah & solusi yang diusulkan..."
                      value={briefSummary}
                      onChange={(e) => setBriefSummary(e.target.value)}
                      className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="staff-brief-notes" className="block font-medium text-foreground">
                      Catatan &amp; Asumsi (Opsional)
                    </label>
                    <Input
                      id="staff-brief-notes"
                      aria-label="Catatan dan asumsi"
                      placeholder="Catatan / asumsi terbuka..."
                      value={notesAndAssumptions}
                      onChange={(e) => setNotesAndAssumptions(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground">Pemecahan Fitur</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setProposedItems((prev) => [
                            ...prev,
                            {
                              id: `p-${Date.now()}-${prev.length}`,
                              title: "",
                              kind: "feature",
                              priority_order: prev.length + 1,
                              done: false,
                            },
                          ])
                        }
                        className="min-h-8 cursor-pointer"
                      >
                        <Plus className="h-3 w-3 mr-1" aria-hidden="true" />
                        <span>Fitur</span>
                      </Button>
                    </div>
                    {proposedItems.map((pItem, idx) => (
                      <div key={pItem.id || idx} className="flex items-center gap-1.5">
                        <Input
                          aria-label={`Fitur usulan ${idx + 1}`}
                          placeholder={`Fitur ${idx + 1}...`}
                          value={pItem.title}
                          onChange={(e) => {
                            const val = e.target.value;
                            setProposedItems((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, title: val } : m))
                            );
                          }}
                          className="flex-1"
                        />
                        <select
                          aria-label={`Jenis fitur ${idx + 1}`}
                          value={pItem.kind || "feature"}
                          onChange={(e) => {
                            const val = e.target.value as RequestKind;
                            setProposedItems((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, kind: val } : m))
                            );
                          }}
                          className="native-select h-9 text-xs cursor-pointer"
                        >
                          <option value="feature">Fitur</option>
                          <option value="integration">Integrasi</option>
                          <option value="improvement">Peningkatan</option>
                          <option value="bug">Perbaikan</option>
                        </select>
                        <button
                          type="button"
                          aria-label={`Hapus fitur ${idx + 1}`}
                          onClick={() =>
                            setProposedItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="h-9 w-9 flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end pt-1">
                    <Button
                      type="submit"
                      size="sm"
                      isLoading={isMutatingStaff}
                      className="min-h-[44px] sm:min-h-9 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                      <span>{consultation.brief_title ? "Perbarui Brief" : "Kirim Brief"}</span>
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </section>
        ) : (
          renderBriefSummaryCard()
        )}
      </div>
    );
  };

  const renderClientRightPanel = () => (
    <div className="space-y-4">
      {renderLiveNoticeBanner()}
      {activeRound && (
        <form
          onSubmit={handleClarifySubmit}
          className="rounded-2xl border border-warning/40 bg-card overflow-hidden"
        >
          <div className="px-5 py-3.5 border-b border-warning/30 bg-warning-subtle/50 space-y-0.5">
            <h2 className="text-sm font-semibold text-foreground">
              Klarifikasi Tertulis (Putaran {activeRound.round}/2)
            </h2>
            <p className="text-xs text-muted-foreground">
              Ada pertanyaan tertulis dari tim untuk dilengkapi agar brief proyek tepat sasaran.
            </p>
          </div>

          <div className="p-5 space-y-4">
            {clarifyErr && (
              <p role="alert" className="text-xs text-destructive font-medium">
                {clarifyErr}
              </p>
            )}

            <div className="space-y-4">
              {activeRound.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-border bg-surface p-3.5 space-y-1.5"
                >
                  <label
                    htmlFor={`clarify-${q.id}`}
                    className="block text-xs font-semibold text-foreground"
                  >
                    {idx + 1}. {q.question}
                  </label>
                  <p className="text-xs text-muted-foreground">Alasan ditanyakan: {q.reason}</p>
                  <textarea
                    id={`clarify-${q.id}`}
                    rows={3}
                    value={answersMap[q.id] ?? ""}
                    onChange={(e) =>
                      setAnswersMap((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder="Tulis jawaban Anda di sini..."
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                isLoading={isAnsweringClarification}
                className="min-h-[44px] sm:min-h-9 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                <span>Kirim Jawaban</span>
              </Button>
            </div>
          </div>
        </form>
      )}

      {renderBriefSummaryCard()}

      {!activeRound && !consultation.brief_title && (
        <section className="rounded-2xl border border-border bg-card p-5 space-y-1.5 text-xs">
          <h2 className="text-sm font-semibold text-foreground">Menunggu Tinjauan Tim GiLabs</h2>
          <p className="text-muted-foreground leading-relaxed">
            Tim engineer sedang mempelajari jawaban formulir discovery Anda. Brief proyek atau
            pertanyaan klarifikasi tertulis akan tampil di panel ini.
          </p>
        </section>
      )}
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer min-h-[44px] px-2 rounded-lg"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Dashboard</span>
          </Link>
          <span className="text-border" aria-hidden="true">
            /
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono text-muted-foreground">
                {consultation.formatted_number || "CON"}
              </span>
              <span className={cn("px-2 py-0.5 rounded-full text-xs font-semibold", meta.className)}>
                {meta.label}
              </span>
              {streamStatus && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium",
                    STREAM_STATUS_META[streamStatus].badgeClass
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn("w-2 h-2 rounded-full", STREAM_STATUS_META[streamStatus].dotClass)}
                  />
                  <span>{STREAM_STATUS_META[streamStatus].label}</span>
                </span>
              )}
              {isStaff && consultation.org_name && (
                <span className="text-xs text-muted-foreground">{consultation.org_name}</span>
              )}
            </div>
            <h1 className="text-base sm:text-lg font-semibold text-foreground truncate">
              {businessName}
            </h1>
          </div>
        </div>

        {consultation.converted_request_id && (
          <Link
            href={`/workspace?request=${consultation.converted_request_id}`}
            className="inline-flex items-center px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover cursor-pointer min-h-[44px] sm:min-h-9"
          >
            Buka Workspace Project
          </Link>
        )}
      </header>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger-subtle p-3 text-xs text-destructive"
        >
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri: Isi Konsultasi & Lampiran (seragam untuk Engineer dan Klien) */}
        <div className="lg:col-span-7 space-y-5 min-w-0">
          {renderAttachmentsCard()}

          <section className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/60">
              <h2 className="text-sm font-semibold text-foreground">
                Jawaban Formulir Discovery
              </h2>
            </div>
            {renderDiscoveryAnswersContent()}
          </section>

          {!isStaff && renderClarificationHistory()}
        </div>

        {/* Kolom Kanan: Panel Tanggapan & Status */}
        <aside className="lg:col-span-5 lg:sticky lg:top-6 min-w-0">
          {isStaff ? renderStaffResponsePanel() : renderClientRightPanel()}
        </aside>
      </div>
    </div>
  );
}

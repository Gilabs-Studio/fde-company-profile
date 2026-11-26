import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import { formatDateID } from "@/shared/lib/format";
import type { WorkspaceMobilePane } from "../stores/useWorkspaceUIStore";
import type {
  StreamConnectionStatus,
  WorkspaceConfirmEstimateInput,
  WorkspaceMessage,
  WorkspaceOrgSummary,
  WorkspaceRequestSummary,
  WorkspaceRoadmapItem,
  WorkspaceThreadSummary,
} from "../types/workspace.types";

export interface WorkspaceViewProps {
  isStaff: boolean;
  orgs?: WorkspaceOrgSummary[];
  selectedOrgId?: string;
  onSelectOrg?: (orgId: string) => void;
  activeChannel: string;
  onSelectChannel: (channel: string) => void;
  mobilePane: WorkspaceMobilePane;
  onSelectMobilePane: (pane: WorkspaceMobilePane) => void;
  threads: WorkspaceThreadSummary[];
  requests: WorkspaceRequestSummary[];
  isRequestsLoading: boolean;
  selectedRequest: WorkspaceRequestSummary | null;
  usedSlots: number;
  totalSlots: number;
  messages: WorkspaceMessage[];
  isLoadingMessages: boolean;
  isMessagesError: boolean;
  onRetryMessages: () => void;
  onSendMessage: (body: string) => Promise<unknown> | void;
  isSending: boolean;
  sendError?: string | null;
  streamStatus: StreamConnectionStatus;
  onCreateRequest: () => void;
  onConfirmEstimate?: (requestId: string, payload: WorkspaceConfirmEstimateInput) => Promise<unknown> | void;
  isConfirmingEstimate?: boolean;
  confirmEstimateError?: string | null;
  onUpdateRoadmap?: (requestId: string, items: WorkspaceRoadmapItem[]) => Promise<unknown> | void;
  isUpdatingRoadmap?: boolean;
  roadmapError?: string | null;
  onTransitionStatus?: (requestId: string, toStatus: string, notes?: string) => Promise<unknown> | void;
  isTransitioning?: boolean;
  transitionError?: string | null;
}

function getStreamLabel(status: StreamConnectionStatus): { label: string; dotClass: string } {
  if (status === "connected") {
    return { label: "Live", dotClass: "bg-success" };
  }
  if (status === "connecting") {
    return { label: "Menghubungkan", dotClass: "bg-warning" };
  }
  return { label: "Sinkron", dotClass: "bg-info" };
}

export function WorkspaceView({
  isStaff,
  orgs = [],
  selectedOrgId = "",
  onSelectOrg,
  activeChannel,
  onSelectChannel,
  mobilePane,
  onSelectMobilePane,
  requests,
  isRequestsLoading,
  selectedRequest,
  usedSlots,
  totalSlots,
  messages,
  isLoadingMessages,
  isMessagesError,
  onRetryMessages,
  onSendMessage,
  isSending,
  sendError,
  streamStatus,
  onCreateRequest,
  onConfirmEstimate,
  isConfirmingEstimate = false,
  confirmEstimateError,
  onUpdateRoadmap,
  isUpdatingRoadmap = false,
  roadmapError,
  onTransitionStatus,
  isTransitioning = false,
  transitionError,
}: WorkspaceViewProps) {
  const [composerText, setComposerText] = React.useState("");
  const [composerError, setComposerError] = React.useState<string | null>(null);
  const [showEstimatePanel, setShowEstimatePanel] = React.useState(true);

  const [showRevisionBox, setShowRevisionBox] = React.useState(false);
  const [revisionNote, setRevisionNote] = React.useState("");
  const [revisionError, setRevisionError] = React.useState<string | null>(null);

  const [estDuration, setEstDuration] = React.useState("");
  const [devNote, setDevNote] = React.useState("");
  const [autoPlan, setAutoPlan] = React.useState(true);
  const [draftRoadmap, setDraftRoadmap] = React.useState<WorkspaceRoadmapItem[]>([]);
  const [newFeatureTitle, setNewFeatureTitle] = React.useState("");
  const [estimateSavedMsg, setEstimateSavedMsg] = React.useState<string | null>(null);
  const [estimateValidationErr, setEstimateValidationErr] = React.useState<string | null>(null);

  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setShowRevisionBox(false);
    setRevisionNote("");
    setRevisionError(null);
    setEstimateSavedMsg(null);
    setEstimateValidationErr(null);

    if (selectedRequest) {
      setEstDuration(selectedRequest.estimated_duration || "");
      setDevNote(selectedRequest.developer_note || "");
      setDraftRoadmap(selectedRequest.roadmap_items ? [...selectedRequest.roadmap_items] : []);
      setAutoPlan(selectedRequest.status === "inbox");
    } else {
      setEstDuration("");
      setDevNote("");
      setDraftRoadmap([]);
    }
  }, [selectedRequest?.id, selectedRequest?.confirmed_at, selectedRequest?.updated_at]);

  React.useEffect(() => {
    if (messagesEndRef.current && typeof messagesEndRef.current.scrollIntoView === "function") {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages.length, activeChannel]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = composerText.trim();
    if (!trimmed) {
      setComposerError("Tulis pesan terlebih dahulu.");
      return;
    }
    setComposerError(null);
    try {
      await onSendMessage(trimmed);
      setComposerText("");
    } catch {
      // Pertahankan isi composer jika gagal terkirim
    }
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleAddFeatureItem = () => {
    const trimmed = newFeatureTitle.trim();
    if (trimmed.length < 2) return;
    setDraftRoadmap((prev) => [
      ...prev,
      {
        id: "",
        title: trimmed,
        priority_order: prev.length + 1,
        done: false,
      },
    ]);
    setNewFeatureTitle("");
  };

  const handleMoveRoadmapItem = async (index: number, delta: -1 | 1, persistImmediately: boolean) => {
    const target = index + delta;
    if (target < 0 || target >= draftRoadmap.length) return;
    const next = [...draftRoadmap];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    const normalized = next.map((item, idx) => ({ ...item, priority_order: idx + 1 }));
    setDraftRoadmap(normalized);

    if (persistImmediately && selectedRequest && onUpdateRoadmap) {
      await onUpdateRoadmap(selectedRequest.id, normalized);
    }
  };

  const handleToggleRoadmapDone = (index: number) => {
    setDraftRoadmap((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, done: !item.done } : item))
    );
  };

  const handleRemoveRoadmapItem = (index: number) => {
    setDraftRoadmap((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((item, idx) => ({ ...item, priority_order: idx + 1 }))
    );
  };

  const handleSaveEstimate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !onConfirmEstimate) return;
    if (estDuration.trim().length < 2) {
      setEstimateValidationErr("Estimasi waktu minimal 2 karakter.");
      return;
    }
    setEstimateValidationErr(null);
    setEstimateSavedMsg(null);
    try {
      await onConfirmEstimate(selectedRequest.id, {
        estimated_duration: estDuration.trim(),
        developer_note: devNote.trim(),
        roadmap_items: draftRoadmap,
        auto_plan: autoPlan,
      });
      setEstimateSavedMsg("Estimasi dikonfirmasi.");
    } catch {
      // Handled via confirmEstimateError
    }
  };

  const handleRequestRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !onTransitionStatus) return;
    if (revisionNote.trim().length < 5) {
      setRevisionError("Catatan revisi minimal 5 karakter.");
      return;
    }
    setRevisionError(null);
    await onTransitionStatus(selectedRequest.id, "active", revisionNote.trim());
    setShowRevisionBox(false);
    setRevisionNote("");
  };

  const streamMeta = getStreamLabel(streamStatus);
  const canClientReorder =
    !isStaff &&
    Boolean(selectedRequest) &&
    (selectedRequest?.status === "inbox" || selectedRequest?.status === "planned");

  const doneFeaturesCount = draftRoadmap.filter((item) => item.done).length;
  const hasAside = Boolean(selectedRequest) && showEstimatePanel;

  return (
    <div className="space-y-4">
      {/* Spacious Top Bar with Dropdown Selectors */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-foreground">Workspace</h1>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground px-2.5 py-1 rounded-full border border-border bg-surface-raised">
            <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", streamMeta.dotClass)} />
            <span>{streamMeta.label}</span>
          </span>
          <span className="hidden sm:inline text-xs text-muted-foreground tabular-nums">
            {usedSlots}/{totalSlots} slot
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isStaff && (
            <select
              id="ws-org-select"
              aria-label="Pilih organisasi klien"
              value={selectedOrgId}
              onChange={(e) => onSelectOrg?.(e.target.value)}
              className="native-select max-w-52 min-h-[44px] sm:min-h-9"
            >
              {orgs.length === 0 ? (
                <option value="">Memuat organisasi...</option>
              ) : (
                orgs.map((org) => (
                  <option key={org.org_id} value={org.org_id}>
                    {org.name} ({org.message_count})
                  </option>
                ))
              )}
            </select>
          )}

          <select
            id="ws-channel-select"
            aria-label="Pilih saluran atau request"
            value={activeChannel}
            disabled={isRequestsLoading && requests.length === 0}
            onChange={(e) => onSelectChannel(e.target.value)}
            className="native-select max-w-64 min-h-[44px] sm:min-h-9"
          >
            <option value="general">Diskusi Umum</option>
            {requests.map((req) => (
              <option key={req.id} value={`req:${req.id}`}>
                #{req.request_number} {req.title} ({req.status})
              </option>
            ))}
          </select>

          {selectedRequest && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowEstimatePanel((prev) => !prev)}
              className="hidden lg:inline-flex min-h-[44px] sm:min-h-9"
            >
              {showEstimatePanel ? "Tutup Panel" : "Estimasi & Fitur"}
            </Button>
          )}

          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={onCreateRequest}
            className="min-h-[44px] sm:min-h-9"
          >
            + Request
          </Button>
        </div>
      </div>

      {/* Mobile Pane Tabs when a Request is Selected */}
      {selectedRequest && (
        <div
          role="tablist"
          aria-label="Panel Workspace"
          className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-secondary lg:hidden"
        >
          {(
            [
              { id: "chat", label: "Live Chat" },
              { id: "roadmap", label: "Estimasi & Fitur" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={mobilePane === tab.id || (mobilePane === "threads" && tab.id === "chat")}
              onClick={() => onSelectMobilePane(tab.id)}
              className={cn(
                "min-h-[44px] rounded-lg text-xs font-medium transition-colors cursor-pointer",
                mobilePane === tab.id || (mobilePane === "threads" && tab.id === "chat")
                  ? "bg-surface-raised text-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Spacious Threads-Style Feed + Optional Right Panel */}
      <div
        className={cn(
          "grid grid-cols-1 gap-5 items-start",
          hasAside ? "lg:grid-cols-12" : "max-w-3xl mx-auto w-full"
        )}
      >
        {/* Main Breathable Conversation Stream */}
        <section
          aria-label="Percakapan Live Chat"
          className={cn(
            "threads-container overflow-hidden flex flex-col",
            hasAside ? "lg:col-span-8" : "w-full",
            selectedRequest && mobilePane === "roadmap" && "hidden lg:flex"
          )}
        >
          <div className="px-5 py-3.5 border-b border-border/60 flex flex-wrap items-center justify-between gap-2 bg-surface-raised/30">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-sm font-semibold text-foreground truncate">
                {selectedRequest
                  ? `#${selectedRequest.request_number} ${selectedRequest.title}`
                  : "Diskusi Umum"}
              </span>
              {selectedRequest && <StatusBadge status={selectedRequest.status} />}
            </div>

            <div className="flex items-center gap-2">
              {selectedRequest && (
                <span className="text-xs text-muted-foreground">
                  {selectedRequest.ui_style || "modern"} / {selectedRequest.color_theme || "obsidian"}
                </span>
              )}

              {!isStaff && selectedRequest?.status === "in_review" && onTransitionStatus && (
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isTransitioning}
                    onClick={() => setShowRevisionBox((prev) => !prev)}
                    className="min-h-[44px] sm:min-h-8"
                  >
                    Revisi
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    isLoading={isTransitioning}
                    onClick={() => onTransitionStatus(selectedRequest.id, "done", "Disetujui klien di Workspace")}
                    className="min-h-[44px] sm:min-h-8"
                  >
                    Setujui
                  </Button>
                </div>
              )}
            </div>
          </div>

          {showRevisionBox && selectedRequest && (
            <form
              onSubmit={handleRequestRevisionSubmit}
              className="px-5 py-3.5 border-b border-border/60 bg-warning-subtle space-y-2"
            >
              <label htmlFor="ws-revision-note" className="block text-xs font-medium text-foreground">
                Catatan Revisi
              </label>
              <div className="flex items-center gap-2">
                <Input
                  id="ws-revision-note"
                  placeholder="Bagian yang perlu diperbaiki..."
                  value={revisionNote}
                  onChange={(e) => {
                    setRevisionNote(e.target.value);
                    if (revisionError) setRevisionError(null);
                  }}
                />
                <Button type="submit" size="sm" isLoading={isTransitioning}>
                  Kirim
                </Button>
              </div>
              {revisionError && (
                <p role="alert" className="text-xs text-destructive">
                  {revisionError}
                </p>
              )}
            </form>
          )}

          {transitionError && (
            <div role="alert" className="px-5 py-2.5 bg-danger-subtle text-destructive text-xs">
              {transitionError}
            </div>
          )}

          {/* Threads-like Breathable Message Feed */}
          <div className="divide-y divide-border/50 max-h-128 overflow-y-auto">
            {isLoadingMessages ? (
              <div className="p-5 space-y-4">
                <Skeleton className="h-14 w-3/4" />
                <Skeleton className="h-14 w-2/3" />
                <Skeleton className="h-14 w-3/4" />
              </div>
            ) : isMessagesError ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-xs text-destructive">Gagal memuat percakapan.</p>
                <Button type="button" variant="secondary" size="sm" onClick={onRetryMessages}>
                  Coba Lagi
                </Button>
              </div>
            ) : messages.length === 0 ? (
              <div className="p-10 text-center space-y-1.5">
                <div className="text-xs font-medium text-foreground">Belum ada pesan</div>
                <p className="text-xs text-muted-foreground">
                  Mulai percakapan di bawah.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isDeveloper = msg.sender_role === "staff";
                return (
                  <article key={msg.id} className="px-5 py-4 space-y-1.5 hover:bg-surface-raised/40 transition-colors">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-foreground truncate">
                          {msg.sender_name}
                        </span>
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-xs shrink-0",
                            isDeveloper
                              ? "bg-secondary text-foreground"
                              : "bg-surface-raised border border-border text-muted-foreground"
                          )}
                        >
                          {isDeveloper ? "Developer" : "Klien"}
                        </span>
                      </div>
                      <span className="text-muted-foreground tabular-nums shrink-0">
                        {formatDateID(msg.created_at)}
                      </span>
                    </div>
                    <p className="text-sm text-foreground/95 whitespace-pre-wrap leading-relaxed">
                      {msg.body}
                    </p>
                  </article>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSend} className="p-4 border-t border-border/60 bg-surface-raised/20 space-y-2">
            {(composerError || sendError) && (
              <p role="alert" className="text-xs text-destructive">
                {composerError || sendError}
              </p>
            )}
            <div className="flex items-end gap-2.5">
              <div className="flex-1">
                <label htmlFor="ws-chat-input" className="sr-only">
                  Tulis pesan live chat
                </label>
                <textarea
                  id="ws-chat-input"
                  rows={2}
                  placeholder="Tulis pesan..."
                  value={composerText}
                  onChange={(e) => {
                    setComposerText(e.target.value);
                    if (composerError) setComposerError(null);
                  }}
                  onKeyDown={handleComposerKeyDown}
                  disabled={isSending}
                  className="flex w-full rounded-xl bg-secondary px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground border border-border focus:outline-none resize-none"
                />
              </div>
              <Button
                type="submit"
                size="default"
                isLoading={isSending}
                className="min-h-[44px] sm:min-h-10 shrink-0"
              >
                Kirim
              </Button>
            </div>
          </form>
        </section>

        {/* Lean Side Panel: Developer Estimate & Feature Priority Order */}
        {hasAside && selectedRequest && (
          <aside
            aria-label="Estimasi dan Prioritas Fitur"
            className={cn(
              "lg:col-span-4 threads-container-raised overflow-hidden flex flex-col divide-y divide-border/50",
              mobilePane !== "roadmap" && "hidden lg:flex"
            )}
          >
            <div className="p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground">Status &amp; Tampilan</span>
                <StatusBadge status={selectedRequest.status} />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="px-2.5 py-1 rounded-lg border border-border bg-surface text-foreground">
                  {selectedRequest.ui_style || "modern"}
                </span>
                <span className="px-2.5 py-1 rounded-lg border border-border bg-surface text-foreground font-mono">
                  {selectedRequest.color_theme || "obsidian"}
                </span>
              </div>

              {!isStaff && (
                <div
                  className={cn(
                    "p-3 rounded-xl border space-y-1 text-xs",
                    selectedRequest.confirmed_at
                      ? "bg-success-subtle border-success/30"
                      : "bg-warning-subtle border-warning/30"
                  )}
                >
                  <div className="font-semibold text-foreground">
                    {selectedRequest.confirmed_at
                      ? selectedRequest.estimated_duration
                      : "Menunggu estimasi developer"}
                  </div>
                  {selectedRequest.developer_note && (
                    <p className="text-foreground/85 leading-relaxed">
                      {selectedRequest.developer_note}
                    </p>
                  )}
                  {selectedRequest.confirmed_by_name && (
                    <div className="text-muted-foreground">
                      Oleh {selectedRequest.confirmed_by_name}
                    </div>
                  )}
                </div>
              )}
            </div>

            {isStaff ? (
              <form onSubmit={handleSaveEstimate} className="p-4 space-y-3">
                <div className="text-xs font-semibold text-foreground">Konfirmasi &amp; Prioritas</div>

                {estimateSavedMsg && (
                  <div role="status" className="p-2.5 rounded-lg bg-success-subtle text-success text-xs">
                    {estimateSavedMsg}
                  </div>
                )}
                {(estimateValidationErr || confirmEstimateError || roadmapError) && (
                  <div role="alert" className="p-2.5 rounded-lg bg-danger-subtle text-destructive text-xs">
                    {estimateValidationErr || confirmEstimateError || roadmapError}
                  </div>
                )}

                <div className="space-y-1">
                  <label htmlFor="ws-est-duration" className="block text-xs font-medium text-foreground">
                    Estimasi Waktu
                  </label>
                  <Input
                    id="ws-est-duration"
                    placeholder="Mis. 3 bulan (1 slot Starter)"
                    value={estDuration}
                    onChange={(e) => setEstDuration(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="ws-dev-note" className="block text-xs font-medium text-foreground">
                    Catatan Developer
                  </label>
                  <textarea
                    id="ws-dev-note"
                    rows={2}
                    placeholder="Pembagian fase..."
                    value={devNote}
                    onChange={(e) => setDevNote(e.target.value)}
                    className="flex w-full rounded-xl bg-secondary p-2.5 text-xs text-foreground placeholder:text-muted-foreground border border-border focus:outline-none resize-y"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      Prioritas ({doneFeaturesCount}/{draftRoadmap.length})
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Input
                      aria-label="Tambah fitur prioritas"
                      placeholder="Tambah fitur..."
                      value={newFeatureTitle}
                      onChange={(e) => setNewFeatureTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddFeatureItem();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={handleAddFeatureItem}
                    >
                      Tambah
                    </Button>
                  </div>

                  {draftRoadmap.length > 0 && (
                    <ol className="space-y-1.5 max-h-48 overflow-y-auto">
                      {draftRoadmap.map((item, idx) => (
                        <li
                          key={item.id || `${item.title}-${idx}`}
                          className="p-2 rounded-lg border border-border bg-surface flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              aria-label={`Tandai selesai ${item.title}`}
                              checked={item.done}
                              onChange={() => handleToggleRoadmapDone(idx)}
                              className="cursor-pointer"
                            />
                            <span
                              className={cn(
                                "truncate",
                                item.done ? "line-through text-muted-foreground" : "text-foreground"
                              )}
                            >
                              {idx + 1}. {item.title}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveRoadmapItem(idx, -1, false)}
                              className="px-1.5 py-0.5 rounded border border-border text-xs text-muted-foreground hover:text-foreground disabled:opacity-40 cursor-pointer"
                            >
                              Naik
                            </button>
                            <button
                              type="button"
                              disabled={idx === draftRoadmap.length - 1}
                              onClick={() => handleMoveRoadmapItem(idx, 1, false)}
                              className="px-1.5 py-0.5 rounded border border-border text-xs text-muted-foreground hover:text-foreground disabled:opacity-40 cursor-pointer"
                            >
                              Turun
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveRoadmapItem(idx)}
                              className="px-1.5 py-0.5 rounded border border-border text-xs text-destructive hover:bg-danger-subtle cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                {selectedRequest.status === "inbox" && (
                  <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoPlan}
                      onChange={(e) => setAutoPlan(e.target.checked)}
                    />
                    <span>Ubah status ke Planned</span>
                  </label>
                )}

                <Button
                  type="submit"
                  variant="default"
                  size="sm"
                  isLoading={isConfirmingEstimate}
                  className="w-full min-h-[44px] sm:min-h-9"
                >
                  Simpan Estimasi
                </Button>

                {onTransitionStatus && (
                  <div className="pt-2 border-t border-border/50 flex flex-wrap gap-2">
                    {selectedRequest.status === "planned" && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        isLoading={isTransitioning}
                        onClick={() => onTransitionStatus(selectedRequest.id, "active")}
                      >
                        Mulai Kerjakan
                      </Button>
                    )}
                    {selectedRequest.status === "active" && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        isLoading={isTransitioning}
                        onClick={() => onTransitionStatus(selectedRequest.id, "in_review")}
                      >
                        Kirim ke Review
                      </Button>
                    )}
                  </div>
                )}
              </form>
            ) : (
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-foreground">Prioritas Fitur</span>
                  {draftRoadmap.length > 0 && (
                    <span className="text-muted-foreground tabular-nums">
                      {doneFeaturesCount}/{draftRoadmap.length}
                    </span>
                  )}
                </div>

                {roadmapError && (
                  <div role="alert" className="p-2.5 rounded-lg bg-danger-subtle text-destructive text-xs">
                    {roadmapError}
                  </div>
                )}

                {draftRoadmap.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Belum ada daftar fitur.</p>
                ) : (
                  <>
                    <ol className="space-y-2">
                      {draftRoadmap.map((item, idx) => (
                        <li
                          key={item.id || `${item.title}-${idx}`}
                          className="p-2.5 rounded-xl border border-border bg-surface flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span
                              className={cn(
                                "font-medium",
                                item.done ? "line-through text-muted-foreground" : "text-foreground"
                              )}
                            >
                              {idx + 1}. {item.title}
                            </span>
                            <div className="text-xs text-muted-foreground">
                              {item.done ? "Selesai" : "Antrean"}
                            </div>
                          </div>

                          {canClientReorder && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0 || isUpdatingRoadmap}
                                onClick={() => handleMoveRoadmapItem(idx, -1, true)}
                                className="px-2 py-1 rounded border border-border text-xs text-muted-foreground hover:text-foreground disabled:opacity-40 cursor-pointer"
                              >
                                Naik
                              </button>
                              <button
                                type="button"
                                disabled={idx === draftRoadmap.length - 1 || isUpdatingRoadmap}
                                onClick={() => handleMoveRoadmapItem(idx, 1, true)}
                                className="px-2 py-1 rounded border border-border text-xs text-muted-foreground hover:text-foreground disabled:opacity-40 cursor-pointer"
                              >
                                Turun
                              </button>
                            </div>
                          )}
                        </li>
                      ))}
                    </ol>
                    {canClientReorder && (
                      <p className="text-xs text-muted-foreground">
                        Ubah urutan sebelum dikerjakan.
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

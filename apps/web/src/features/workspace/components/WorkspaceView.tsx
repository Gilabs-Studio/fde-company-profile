import * as React from "react";
import {
  ArrowLeft,
  ArrowUp,
  GripVertical,
  Loader2,
  Plus,
} from "lucide-react";
import { Link } from "@/i18n/routing";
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
  projectPriorityRank?: number;
  messages: WorkspaceMessage[];
  isLoadingMessages: boolean;
  isMessagesError: boolean;
  onRetryMessages: () => void;
  onSendMessage: (body: string) => Promise<unknown> | void;
  isSending: boolean;
  sendError?: string | null;
  streamStatus: StreamConnectionStatus;
  onCreateRequest: () => void;
  onAddRoadmapItem?: (requestId: string, title: string) => Promise<unknown> | void;
  isAddingRoadmapItem?: boolean;
  addRoadmapError?: string | null;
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

const STARTER_PROMPTS = [
  "Prioritaskan fitur MVP",
  "Breakdown milestone FDE",
  "Cek estimasi rilis",
] as const;

function getStreamMeta(status: StreamConnectionStatus): { label: string; dotClass: string } {
  if (status === "connected") return { label: "Live", dotClass: "bg-success" };
  if (status === "connecting") return { label: "Menghubungkan", dotClass: "bg-warning" };
  return { label: "Sinkron", dotClass: "bg-info" };
}

export function WorkspaceView({
  isStaff,
  selectedOrgId,
  activeChannel,
  mobilePane,
  onSelectMobilePane,
  isRequestsLoading,
  selectedRequest,
  projectPriorityRank = 1,
  messages,
  isLoadingMessages,
  isMessagesError,
  onRetryMessages,
  onSendMessage,
  isSending,
  sendError,
  streamStatus,
  onCreateRequest,
  onAddRoadmapItem,
  isAddingRoadmapItem = false,
  addRoadmapError,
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
  const [newItemTitle, setNewItemTitle] = React.useState("");
  const [newItemError, setNewItemError] = React.useState<string | null>(null);
  const [draggingIdx, setDraggingIdx] = React.useState<number | null>(null);

  const [showRevisionBox, setShowRevisionBox] = React.useState(false);
  const [revisionNote, setRevisionNote] = React.useState("");
  const [revisionError, setRevisionError] = React.useState<string | null>(null);

  const [estDuration, setEstDuration] = React.useState("");
  const [targetStartDate, setTargetStartDate] = React.useState("");
  const [targetEndDate, setTargetEndDate] = React.useState("");
  const [devNote, setDevNote] = React.useState("");
  const [autoPlan, setAutoPlan] = React.useState(true);
  const [draftRoadmap, setDraftRoadmap] = React.useState<WorkspaceRoadmapItem[]>([]);
  const [estimateSavedMsg, setEstimateSavedMsg] = React.useState<string | null>(null);
  const [estimateValidationErr, setEstimateValidationErr] = React.useState<string | null>(null);

  const chatBottomRef = React.useRef<HTMLDivElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    setShowRevisionBox(false);
    setRevisionNote("");
    setRevisionError(null);
    setEstimateSavedMsg(null);
    setEstimateValidationErr(null);
    setNewItemTitle("");
    setNewItemError(null);

    if (selectedRequest) {
      setEstDuration(selectedRequest.estimated_duration || "");
      setTargetStartDate(selectedRequest.target_start_date || "");
      setTargetEndDate(selectedRequest.target_end_date || "");
      setDevNote(selectedRequest.developer_note || "");
      setDraftRoadmap(selectedRequest.roadmap_items ? [...selectedRequest.roadmap_items] : []);
      setAutoPlan(selectedRequest.status === "inbox");
    } else {
      setEstDuration("");
      setTargetStartDate("");
      setTargetEndDate("");
      setDevNote("");
      setDraftRoadmap([]);
    }
  }, [
    selectedRequest?.id,
    selectedRequest?.confirmed_at,
    selectedRequest?.updated_at,
    selectedRequest?.roadmap_items,
    selectedRequest?.target_start_date,
    selectedRequest?.target_end_date,
  ]);

  React.useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, activeChannel]);

  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [composerText]);

  const handleSend = async (customText?: string) => {
    const raw = typeof customText === "string" ? customText : composerText;
    const trimmed = raw.trim();
    if (!trimmed) {
      setComposerError("Tulis pesan terlebih dahulu.");
      return;
    }
    setComposerError(null);
    try {
      await onSendMessage(trimmed);
      if (typeof customText !== "string") {
        setComposerText("");
      }
    } catch {
      // Pertahankan isi input
    }
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const handleAddProjectFeature = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;
    const trimmed = newItemTitle.trim();
    if (trimmed.length < 2) {
      setNewItemError("Minimal 2 karakter.");
      return;
    }
    setNewItemError(null);

    if (onAddRoadmapItem) {
      await onAddRoadmapItem(selectedRequest.id, trimmed);
      setNewItemTitle("");
    }
  };

  const handleReorderRoadmap = async (fromIdx: number, toIdx: number, persistImmediately: boolean) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= draftRoadmap.length) return;
    const next = [...draftRoadmap];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    const normalized = next.map((item, idx) => ({ ...item, priority_order: idx + 1 }));
    setDraftRoadmap(normalized);

    if (persistImmediately && selectedRequest && onUpdateRoadmap) {
      await onUpdateRoadmap(selectedRequest.id, normalized);
    }
  };

  const handleToggleRoadmapDone = async (index: number) => {
    const updated = draftRoadmap.map((item, idx) =>
      idx === index ? { ...item, done: !item.done } : item
    );
    setDraftRoadmap(updated);
    if (isStaff && selectedRequest && onUpdateRoadmap) {
      await onUpdateRoadmap(selectedRequest.id, updated);
    }
  };

  const handleRemoveRoadmapItem = async (index: number) => {
    const updated = draftRoadmap
      .filter((_, idx) => idx !== index)
      .map((item, idx) => ({ ...item, priority_order: idx + 1 }));
    setDraftRoadmap(updated);
    if (isStaff && selectedRequest && onUpdateRoadmap) {
      await onUpdateRoadmap(selectedRequest.id, updated);
    }
  };

  const handleSaveEstimate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !onConfirmEstimate) return;
    if (targetStartDate && targetEndDate && targetEndDate < targetStartDate) {
      setEstimateValidationErr("Target selesai tidak boleh sebelum tanggal mulai.");
      return;
    }
    if (!targetStartDate && !targetEndDate && estDuration.trim().length < 2) {
      setEstimateValidationErr("Isi tanggal mulai & selesai atau estimasi waktu.");
      return;
    }
    setEstimateValidationErr(null);
    setEstimateSavedMsg(null);
    try {
      await onConfirmEstimate(selectedRequest.id, {
        estimated_duration: estDuration.trim() || undefined,
        target_start_date: targetStartDate || undefined,
        target_end_date: targetEndDate || undefined,
        developer_note: devNote.trim(),
        roadmap_items: draftRoadmap,
        auto_plan: autoPlan,
      });
      setEstimateSavedMsg("Perkiraan disimpan.");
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

  if (isRequestsLoading) {
    return (
      <div className="space-y-4 py-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (!selectedRequest) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="threads-container p-10 text-center max-w-md space-y-3">
          <div className="text-sm font-semibold text-foreground">Belum ada project dipilih</div>
          <p className="text-xs text-muted-foreground">
            Pilih project di sidebar atau buat project baru untuk mulai mengirim request fitur dan berdiskusi dengan FDE.
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <Link
              href="/dashboard"
              className="px-3 py-2 rounded-xl border border-border text-xs font-medium text-foreground hover:bg-secondary cursor-pointer"
            >
              Ke Dashboard
            </Link>
            <Button type="button" variant="default" size="sm" onClick={onCreateRequest}>
              + Project Baru
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const streamMeta = getStreamMeta(streamStatus);
  const canClientReorder =
    !isStaff &&
    (selectedRequest.status === "inbox" || selectedRequest.status === "planned");
  const canAddFeature =
    isStaff || (selectedRequest.status !== "done" && selectedRequest.status !== "cancelled");
  const doneCount = draftRoadmap.filter((item) => item.done).length;

  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-4">
      {/* Isolated Project Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link
              href={isStaff && selectedOrgId ? `/dashboard?org=${selectedOrgId}` : "/dashboard"}
              className="inline-flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
            <span>/</span>
            <span className="tabular-nums">Prioritas #{projectPriorityRank}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-foreground truncate">
              {selectedRequest.title}
            </h1>
            <StatusBadge status={selectedRequest.status} />
            <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">
              {selectedRequest.ui_style || "normal"}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-muted-foreground font-mono">
              {selectedRequest.color_theme || "obsidian"}
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onCreateRequest}
          className="min-h-[44px] sm:min-h-9 shrink-0"
        >
          <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
          <span>Project Baru</span>
        </Button>
      </div>

      {/* Mobile Tab Switcher */}
      <div
        role="tablist"
        aria-label="Panel Project"
        className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-secondary lg:hidden shrink-0"
      >
        {(
          [
            { id: "roadmap", label: "Request & Milestone" },
            { id: "chat", label: "Chat FDE" },
          ] as const
        ).map((tab) => {
          const active = tab.id === "chat" ? mobilePane === "chat" : mobilePane !== "chat";
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectMobilePane(tab.id)}
              className={cn(
                "min-h-[44px] rounded-lg text-xs font-medium transition-colors cursor-pointer",
                active
                  ? "bg-surface-raised text-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Isolated Single-Project Split Workspace: Request/Milestones + Dedicated Live Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
        {/* LEFT PANE: Sub-Requests, Milestones, & FDE Estimate for THIS Project */}
        <section
          aria-label="Request dan Milestone Project"
          className={cn(
            "lg:col-span-6 threads-container p-5 flex flex-col min-h-0 overflow-y-auto space-y-5",
            mobilePane === "chat" && "hidden lg:flex"
          )}
        >
          {/* Project Brief & Estimate */}
          <div className="space-y-3">
            {selectedRequest.description && (
              <p className="text-xs text-muted-foreground leading-relaxed">
                {selectedRequest.description}
              </p>
            )}

            {!isStaff && (
              <div
                className={cn(
                  "p-3.5 rounded-xl border text-xs space-y-1",
                  selectedRequest.confirmed_at
                    ? "bg-success-subtle border-success/30"
                    : "bg-warning-subtle border-warning/30"
                )}
              >
                <div className="font-semibold text-foreground">
                  {selectedRequest.confirmed_at
                    ? `Perkiraan FDE: ${selectedRequest.estimated_duration}`
                    : "Menunggu konfirmasi perkiraan FDE"}
                </div>
                {selectedRequest.developer_note && (
                  <p className="text-foreground/85 leading-relaxed">
                    {selectedRequest.developer_note}
                  </p>
                )}
              </div>
            )}

            {!isStaff && selectedRequest.status === "in_review" && onTransitionStatus && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isTransitioning}
                    onClick={() => setShowRevisionBox((prev) => !prev)}
                  >
                    Revisi
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    isLoading={isTransitioning}
                    onClick={() =>
                      onTransitionStatus(selectedRequest.id, "done", "Disetujui klien")
                    }
                  >
                    Setujui Hasil
                  </Button>
                </div>

                {showRevisionBox && (
                  <form
                    onSubmit={handleRequestRevisionSubmit}
                    className="p-3 rounded-xl bg-warning-subtle space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <Input
                        aria-label="Catatan revisi"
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
              </div>
            )}

            {transitionError && (
              <div role="alert" className="p-2 rounded-lg bg-danger-subtle text-destructive text-xs">
                {transitionError}
              </div>
            )}
          </div>

          {/* Per-Project Sub-Request / Feature Form + Priority List */}
          <div className="space-y-3 border-t border-border/50 pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">
                Request &amp; Milestone ({doneCount}/{draftRoadmap.length})
              </span>
              {canClientReorder && draftRoadmap.length > 1 && (
                <span className="text-muted-foreground">Geser untuk atur prioritas</span>
              )}
            </div>

            {canAddFeature && onAddRoadmapItem && (
              <form onSubmit={handleAddProjectFeature} className="flex items-center gap-2">
                <Input
                  aria-label="Tambah request di project ini"
                  placeholder={`Tambah fitur khusus ${selectedRequest.title}...`}
                  value={newItemTitle}
                  onChange={(e) => {
                    setNewItemTitle(e.target.value);
                    if (newItemError) setNewItemError(null);
                  }}
                />
                <Button
                  type="submit"
                  variant="secondary"
                  size="sm"
                  isLoading={isAddingRoadmapItem}
                  className="min-h-[44px] sm:min-h-9 shrink-0"
                >
                  Tambah
                </Button>
              </form>
            )}

            {(newItemError || addRoadmapError || roadmapError) && (
              <p role="alert" className="text-xs text-destructive">
                {newItemError || addRoadmapError || roadmapError}
              </p>
            )}

            {draftRoadmap.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-border text-xs text-muted-foreground text-center">
                Belum ada request fitur di project ini.
              </div>
            ) : (
              <ol className="space-y-1.5">
                {draftRoadmap.map((item, idx) => {
                  const canDrag = isStaff || canClientReorder;
                  return (
                    <li
                      key={item.id || `${item.title}-${idx}`}
                      draggable={canDrag}
                      onDragStart={() => setDraggingIdx(idx)}
                      onDragOver={(e) => {
                        if (canDrag) e.preventDefault();
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggingIdx !== null) {
                          void handleReorderRoadmap(draggingIdx, idx, true);
                        }
                        setDraggingIdx(null);
                      }}
                      onDragEnd={() => setDraggingIdx(null)}
                      className="p-2.5 rounded-xl border border-border/60 bg-surface-raised flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {canDrag && (
                          <GripVertical
                            className="h-3.5 w-3.5 text-muted-foreground/60 cursor-grab shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {isStaff && (
                          <input
                            type="checkbox"
                            aria-label={`Selesai ${item.title}`}
                            checked={item.done}
                            onChange={() => void handleToggleRoadmapDone(idx)}
                            className="cursor-pointer"
                          />
                        )}
                        <span
                          className={cn(
                            "font-medium truncate",
                            item.done ? "line-through text-muted-foreground" : "text-foreground"
                          )}
                        >
                          {idx + 1}. {item.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {canDrag && (
                          <>
                            <button
                              type="button"
                              disabled={idx === 0 || isUpdatingRoadmap}
                              onClick={() => void handleReorderRoadmap(idx, idx - 1, true)}
                              className="px-2 py-0.5 rounded border border-border text-xs text-muted-foreground hover:text-foreground disabled:opacity-40 cursor-pointer"
                            >
                              Naik
                            </button>
                            <button
                              type="button"
                              disabled={idx === draftRoadmap.length - 1 || isUpdatingRoadmap}
                              onClick={() => void handleReorderRoadmap(idx, idx + 1, true)}
                              className="px-2 py-0.5 rounded border border-border text-xs text-muted-foreground hover:text-foreground disabled:opacity-40 cursor-pointer"
                            >
                              Turun
                            </button>
                          </>
                        )}
                        {isStaff && (
                          <button
                            type="button"
                            onClick={() => void handleRemoveRoadmapItem(idx)}
                            className="px-2 py-0.5 rounded border border-border text-xs text-destructive hover:bg-danger-subtle cursor-pointer"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {/* Staff Estimate & Lifecycle Controls */}
          {isStaff && (
            <form onSubmit={handleSaveEstimate} className="space-y-3 border-t border-border/50 pt-4">
              <div className="text-xs font-semibold text-foreground">
                Konfirmasi Perkiraan FDE
              </div>

              {estimateSavedMsg && (
                <div role="status" className="p-2 rounded-lg bg-success-subtle text-success text-xs">
                  {estimateSavedMsg}
                </div>
              )}
              {(estimateValidationErr || confirmEstimateError) && (
                <div role="alert" className="p-2 rounded-lg bg-danger-subtle text-destructive text-xs">
                  {estimateValidationErr || confirmEstimateError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label htmlFor="ws-est-start" className="block text-xs font-medium text-foreground">
                    Mulai Pengerjaan
                  </label>
                  <Input
                    id="ws-est-start"
                    type="date"
                    value={targetStartDate}
                    onChange={(e) => setTargetStartDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="ws-est-end" className="block text-xs font-medium text-foreground">
                    Target Selesai
                  </label>
                  <Input
                    id="ws-est-end"
                    type="date"
                    value={targetEndDate}
                    min={targetStartDate || undefined}
                    onChange={(e) => setTargetEndDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label htmlFor="ws-est-duration" className="block text-xs font-medium text-foreground">
                    Ringkasan Durasi (opsional)
                  </label>
                  <Input
                    id="ws-est-duration"
                    placeholder="Otomatis dari tanggal"
                    value={estDuration}
                    onChange={(e) => setEstDuration(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="ws-dev-note" className="block text-xs font-medium text-foreground">
                    Catatan Scope FDE
                  </label>
                  <Input
                    id="ws-dev-note"
                    placeholder="Pembagian fase agen..."
                    value={devNote}
                    onChange={(e) => setDevNote(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {selectedRequest.status === "inbox" ? (
                  <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoPlan}
                      onChange={(e) => setAutoPlan(e.target.checked)}
                    />
                    <span>Set ke Planned</span>
                  </label>
                ) : (
                  <div className="flex items-center gap-2">
                    {onTransitionStatus && selectedRequest.status === "planned" && (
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
                    {onTransitionStatus && selectedRequest.status === "active" && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        isLoading={isTransitioning}
                        onClick={() => onTransitionStatus(selectedRequest.id, "in_review")}
                      >
                        Kirim Review
                      </Button>
                    )}
                  </div>
                )}

                <Button type="submit" variant="default" size="sm" isLoading={isConfirmingEstimate}>
                  Simpan Perkiraan
                </Button>
              </div>
            </form>
          )}
        </section>

        {/* RIGHT PANE: Dedicated Live Chat FDE (thread-management Planner Style) */}
        <section
          aria-label={`Diskusi ${selectedRequest.title}`}
          className={cn(
            "lg:col-span-6 threads-container flex flex-col min-h-0 overflow-hidden bg-background",
            mobilePane !== "chat" && "hidden lg:flex"
          )}
        >
          <div className="px-4 py-3 border-b border-border/50 flex items-center justify-between gap-2 shrink-0">
            <span className="text-xs font-semibold text-foreground truncate">
              Diskusi {selectedRequest.title}
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1.5 shrink-0">
              <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", streamMeta.dotClass)} />
              <span>{streamMeta.label}</span>
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-5">
            {isLoadingMessages ? (
              <div className="space-y-4">
                <Skeleton className="h-12 w-3/4" />
                <Skeleton className="h-10 w-2/3 ml-auto rounded-3xl" />
              </div>
            ) : isMessagesError ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-xs text-destructive">Gagal memuat diskusi.</p>
                <Button type="button" variant="secondary" size="sm" onClick={onRetryMessages}>
                  Coba Lagi
                </Button>
              </div>
            ) : messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-8">
                <div className="text-sm font-medium text-foreground">
                  Diskusi khusus {selectedRequest.title}
                </div>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {STARTER_PROMPTS.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => void handleSend(starter)}
                      className="rounded-full border border-border/60 bg-secondary/40 hover:bg-secondary text-xs px-3 py-1.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isFde = msg.sender_role === "staff";
                if (!isFde) {
                  return (
                    <div key={msg.id} className="flex flex-col items-end space-y-1">
                      <div className="rounded-3xl rounded-tr-sm px-4 py-2.5 bg-secondary text-foreground text-sm leading-relaxed max-w-md whitespace-pre-wrap">
                        {msg.body}
                      </div>
                      <span className="text-xs text-muted-foreground pr-1 tabular-nums">
                        {msg.sender_name} • {formatDateID(msg.created_at)}
                      </span>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        FDE • {msg.sender_name}
                      </span>
                      <span className="tabular-nums">{formatDateID(msg.created_at)}</span>
                    </div>
                    <div className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                      {msg.body}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={chatBottomRef} />
          </div>

          <form onSubmit={(e) => { e.preventDefault(); void handleSend(); }} className="p-3 pt-1 shrink-0">
            {(composerError || sendError) && (
              <p role="alert" className="text-xs text-destructive px-2 pb-1.5">
                {composerError || sendError}
              </p>
            )}
            <div className="rounded-3xl bg-secondary/80 border border-border/60 focus-within:border-border-strong p-2 flex items-end gap-2 transition-colors">
              <label htmlFor="ws-chat-input" className="sr-only">
                Tulis pesan ke FDE
              </label>
              <textarea
                ref={textareaRef}
                id="ws-chat-input"
                rows={1}
                placeholder={`Tulis pesan tentang ${selectedRequest.title}...`}
                value={composerText}
                onChange={(e) => {
                  setComposerText(e.target.value);
                  if (composerError) setComposerError(null);
                }}
                onKeyDown={handleComposerKeyDown}
                disabled={isSending}
                className="flex-1 resize-none bg-transparent px-2.5 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none border-0 leading-relaxed min-h-9 max-h-32"
              />
              <button
                type="submit"
                disabled={isSending}
                aria-label="Kirim pesan"
                className="h-9 w-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 active:scale-95 transition-all cursor-pointer shrink-0 disabled:opacity-50"
              >
                {isSending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

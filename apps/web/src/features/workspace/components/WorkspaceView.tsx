import * as React from "react";
import {
  ArrowLeft,
  ArrowUp,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  GripVertical,
  Loader2,
  Plus,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { StatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import { formatDateID } from "@/shared/lib/format";
import { FeatureGanttMini } from "./FeatureGanttMini";
import type { WorkspaceMobilePane } from "../stores/useWorkspaceUIStore";
import type {
  StreamConnectionStatus,
  WorkspaceConfirmEstimateInput,
  WorkspaceMessage,
  WorkspaceOrgSummary,
  WorkspaceRequestSummary,
  WorkspaceRoadmapItem,
  WorkspaceRoadmapKind,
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
  onAddRoadmapItem?: (
    requestId: string,
    payload:
      | string
      | {
          title: string;
          description?: string;
          kind?: WorkspaceRoadmapKind;
          start_date?: string;
          end_date?: string;
        }
  ) => Promise<unknown> | void;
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

const KIND_LABELS: Record<string, string> = {
  feature: "Fitur Baru",
  improvement: "Peningkatan",
  integration: "Integrasi",
  bug: "Perbaikan Bug",
  question: "Konsultasi",
};

const KIND_OPTIONS = [
  { value: "feature", label: "Fitur Baru" },
  { value: "improvement", label: "Peningkatan" },
  { value: "integration", label: "Integrasi" },
  { value: "bug", label: "Perbaikan Bug" },
  { value: "question", label: "Konsultasi" },
] as const;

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
  onUpdateRoadmap,
  isUpdatingRoadmap = false,
  roadmapError,
  onTransitionStatus,
  isTransitioning = false,
  transitionError,
}: WorkspaceViewProps) {
  const [composerText, setComposerText] = React.useState("");
  const [composerError, setComposerError] = React.useState<string | null>(null);
  const [isAddFeatureModalOpen, setIsAddFeatureModalOpen] = React.useState(false);
  const [newItemTitle, setNewItemTitle] = React.useState("");
  const [newItemKind, setNewItemKind] = React.useState<WorkspaceRoadmapKind>("feature");
  const [newItemDesc, setNewItemDesc] = React.useState("");
  const [newItemError, setNewItemError] = React.useState<string | null>(null);
  const [draggingIdx, setDraggingIdx] = React.useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = React.useState<number | null>(null);
  const [expandedItemKey, setExpandedItemKey] = React.useState<string | null>(null);
  const [roadmapViewMode, setRoadmapViewMode] = React.useState<"list" | "gantt">("list");
  const [scheduleSavedMsg, setScheduleSavedMsg] = React.useState<string | null>(null);

  const [showRevisionBox, setShowRevisionBox] = React.useState(false);
  const [revisionNote, setRevisionNote] = React.useState("");
  const [revisionError, setRevisionError] = React.useState<string | null>(null);

  const [draftRoadmap, setDraftRoadmap] = React.useState<WorkspaceRoadmapItem[]>([]);

  const chatBottomRef = React.useRef<HTMLDivElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    setShowRevisionBox(false);
    setRevisionNote("");
    setRevisionError(null);
    setScheduleSavedMsg(null);
    setNewItemTitle("");
    setNewItemDesc("");
    setNewItemKind("feature");
    setNewItemError(null);
    setIsAddFeatureModalOpen(false);

    if (selectedRequest) {
      setDraftRoadmap(selectedRequest.roadmap_items ? [...selectedRequest.roadmap_items] : []);
    } else {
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
    chatBottomRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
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
    if (!selectedRequest || isStaff) return;
    const trimmed = newItemTitle.trim();
    if (trimmed.length < 2) {
      setNewItemError("Nama fitur minimal 2 karakter.");
      return;
    }
    setNewItemError(null);

    if (onAddRoadmapItem) {
      await onAddRoadmapItem(selectedRequest.id, {
        title: trimmed,
        description: newItemDesc.trim(),
        kind: newItemKind,
      });
      setNewItemTitle("");
      setNewItemDesc("");
      setNewItemKind("feature");
      setIsAddFeatureModalOpen(false);
    }
  };

  const handleSaveRoadmapList = async (items: WorkspaceRoadmapItem[]) => {
    setScheduleSavedMsg(null);
    setDraftRoadmap(items);
    if (selectedRequest && onUpdateRoadmap) {
      await onUpdateRoadmap(selectedRequest.id, items);
      setScheduleSavedMsg("Jadwal fitur disimpan.");
    }
  };

  const handleReorderRoadmap = async (fromIdx: number, toIdx: number, persistImmediately: boolean) => {
    if (isStaff || fromIdx === toIdx || toIdx < 0 || toIdx >= draftRoadmap.length) return;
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
          {!isStaff && (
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
          )}
        </div>
      </div>
    );
  }

  const streamMeta = getStreamMeta(streamStatus);
  const canClientReorder =
    !isStaff &&
    (selectedRequest.status === "inbox" || selectedRequest.status === "planned");
  const canAddFeature =
    !isStaff && selectedRequest.status !== "done" && selectedRequest.status !== "cancelled";
  const doneCount = draftRoadmap.filter((item) => item.done).length;
  const scheduledCount = draftRoadmap.filter(
    (item) => item.done || Boolean(item.start_date && item.end_date)
  ).length;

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

        {!isStaff && (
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
        )}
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

            {isStaff ? (
              <div className="p-3.5 rounded-xl border border-border bg-surface-raised flex flex-wrap items-center justify-between gap-2.5 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-semibold text-foreground">
                    Jadwal Fitur: {scheduledCount}/{draftRoadmap.length} terjadwal
                    {selectedRequest.estimated_duration ? ` • ${selectedRequest.estimated_duration}` : ""}
                  </div>
                  <p className="text-text-muted">
                    Setujui request masuk dan atur jadwal masing-masing fitur di bawah atau lewat Gantt Fitur.
                  </p>
                </div>

                {onTransitionStatus && (
                  <div className="flex items-center gap-2 shrink-0">
                    {selectedRequest.status === "inbox" && (
                      <Button
                        type="button"
                        size="sm"
                        isLoading={isTransitioning}
                        onClick={() =>
                          void onTransitionStatus(selectedRequest.id, "planned", "Request disetujui FDE")
                        }
                        className="min-h-9 cursor-pointer"
                      >
                        Approve Request
                      </Button>
                    )}
                    {selectedRequest.status === "planned" && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        isLoading={isTransitioning}
                        onClick={() => void onTransitionStatus(selectedRequest.id, "active")}
                        className="min-h-9 cursor-pointer"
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
                        onClick={() => void onTransitionStatus(selectedRequest.id, "in_review")}
                        className="min-h-9 cursor-pointer"
                      >
                        Kirim Review
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div
                className={cn(
                  "p-3.5 rounded-xl border text-xs space-y-1",
                  selectedRequest.confirmed_at || selectedRequest.status !== "inbox"
                    ? "bg-success-subtle border-success/30"
                    : "bg-warning-subtle border-warning/30"
                )}
              >
                <div className="font-semibold text-foreground">
                  {selectedRequest.confirmed_at || selectedRequest.status !== "inbox"
                    ? `Disetujui FDE${selectedRequest.estimated_duration ? `: ${selectedRequest.estimated_duration}` : ""}`
                    : "Menunggu persetujuan FDE"}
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

          {/* Per-Project Sub-Request / Feature List & Gantt Fitur */}
          <div className="space-y-3 border-t border-border/50 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">
                  Request &amp; Milestone ({doneCount}/{draftRoadmap.length})
                </span>
                {canAddFeature && onAddRoadmapItem && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setNewItemError(null);
                      setIsAddFeatureModalOpen(true);
                    }}
                    className="h-8 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                    <span>Tambah Fitur</span>
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-2">
                {/* {canClientReorder && draftRoadmap.length > 1 && roadmapViewMode === "list" && (
                  <span className="text-muted-foreground">Geser untuk atur prioritas</span>
                )} */}
                {(isStaff || draftRoadmap.some((it) => Boolean(it.start_date && it.end_date))) && (
                  <div className="inline-flex rounded-md border border-border p-0.5 bg-surface">
                    <button
                      type="button"
                      onClick={() => setRoadmapViewMode("list")}
                      className={cn(
                        "px-2 py-0.5 rounded text-xs cursor-pointer",
                        roadmapViewMode === "list"
                          ? "bg-primary text-primary-foreground font-medium"
                          : "text-text-muted hover:text-text"
                      )}
                    >
                      Daftar
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoadmapViewMode("gantt")}
                      className={cn(
                        "px-2 py-0.5 rounded text-xs cursor-pointer",
                        roadmapViewMode === "gantt"
                          ? "bg-primary text-primary-foreground font-medium"
                          : "text-text-muted hover:text-text"
                      )}
                    >
                      Gantt Fitur
                    </button>
                  </div>
                )}
              </div>
            </div>

            {scheduleSavedMsg && (
              <p role="status" className="text-xs text-success">
                {scheduleSavedMsg}
              </p>
            )}

            {(newItemError || addRoadmapError || roadmapError) && (
              <p role="alert" className="text-xs text-destructive">
                {newItemError || addRoadmapError || roadmapError}
              </p>
            )}

            {roadmapViewMode === "gantt" ? (
              <FeatureGanttMini
                items={draftRoadmap}
                projectStartDate={selectedRequest.target_start_date}
                projectEndDate={selectedRequest.target_end_date}
                canEdit={isStaff}
                isSaving={isUpdatingRoadmap}
                onUpdateItems={(nextItems) => void handleSaveRoadmapList(nextItems)}
              />
            ) : draftRoadmap.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-border text-xs text-muted-foreground text-center">
                Belum ada request fitur di project ini.
              </div>
            ) : (
              <ol className="space-y-1.5">
                {draftRoadmap.map((item, idx) => {
                  const canClientItemDrag = !isStaff && canClientReorder;
                  const itemKey = item.id || `${item.title}-${idx}`;
                  const isExpanded = expandedItemKey === itemKey;
                  const hasSchedule = Boolean(item.start_date && item.end_date);
                  const isDragging = draggingIdx === idx;
                  const isDragTarget = dragOverIdx === idx && draggingIdx !== idx;
                  return (
                    <li
                      key={itemKey}
                      draggable={canClientItemDrag && !isExpanded}
                      onDragStart={() => {
                        if (canClientItemDrag) setDraggingIdx(idx);
                      }}
                      onDragOver={(e) => {
                        if (!canClientItemDrag) return;
                        e.preventDefault();
                        if (dragOverIdx !== idx) setDragOverIdx(idx);
                      }}
                      onDragLeave={() => {
                        if (dragOverIdx === idx) setDragOverIdx(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggingIdx !== null) {
                          void handleReorderRoadmap(draggingIdx, idx, true);
                        }
                        setDraggingIdx(null);
                        setDragOverIdx(null);
                      }}
                      onDragEnd={() => {
                        setDraggingIdx(null);
                        setDragOverIdx(null);
                      }}
                      className={cn(
                        "rounded-xl border text-xs overflow-hidden transition-colors",
                        isDragging
                          ? "opacity-50 border-dashed border-primary bg-surface-raised"
                          : isDragTarget
                          ? "border-primary bg-primary/5 ring-2 ring-focus-ring"
                          : "border-border/60 bg-surface-raised"
                      )}
                    >
                      <div className="p-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {canClientItemDrag && (
                            <button
                              type="button"
                              disabled={isUpdatingRoadmap}
                              onKeyDown={(e) => {
                                if (e.key === "ArrowUp") {
                                  e.preventDefault();
                                  void handleReorderRoadmap(idx, idx - 1, true);
                                } else if (e.key === "ArrowDown") {
                                  e.preventDefault();
                                  void handleReorderRoadmap(idx, idx + 1, true);
                                }
                              }}
                              aria-label={`Seret atau tekan panah atas/bawah untuk mengurutkan ${item.title}`}
                              aria-roledescription="item dapat diurutkan"
                              className="drag-handle-touch p-1 -ml-1 text-muted-foreground/60 hover:text-foreground cursor-grab active:cursor-grabbing rounded shrink-0"
                            >
                              <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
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
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() => setExpandedItemKey(isExpanded ? null : itemKey)}
                            className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer"
                          >
                            <ChevronDown
                              className={cn(
                                "h-3.5 w-3.5 text-muted-foreground transition-transform shrink-0",
                                isExpanded && "rotate-180"
                              )}
                              aria-hidden="true"
                            />
                            <span
                              className={cn(
                                "font-medium truncate",
                                item.done ? "line-through text-muted-foreground" : "text-foreground"
                              )}
                            >
                              {idx + 1}. {item.title}
                            </span>
                          </button>
                          <span className="px-1.5 py-0.5 rounded bg-surface border border-border text-xs text-text-muted shrink-0">
                            {KIND_LABELS[item.kind || "feature"] || "Fitur Baru"}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isStaff ? (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
                                item.done
                                  ? "bg-success-subtle text-success"
                                  : hasSchedule
                                  ? "bg-info-subtle text-info"
                                  : "bg-warning-subtle text-warning"
                              )}
                            >
                              {item.done ? (
                                <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                              ) : hasSchedule ? (
                                <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                              ) : (
                                <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                              )}
                              <span className="tabular-nums">
                                {item.done
                                  ? "Selesai"
                                  : hasSchedule
                                  ? `Terjadwal ${item.start_date!.slice(5)}–${item.end_date!.slice(5)}`
                                  : "Belum Dijadwalkan"}
                              </span>
                            </span>
                          ) : null}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="px-3 pb-3 pt-2 border-t border-border/40 bg-surface/60 space-y-2.5">
                          <div className="space-y-1">
                            <p className="text-xs text-text-muted leading-relaxed">
                              {item.description?.trim()
                                ? item.description
                                : "Belum ada deskripsi detail untuk fitur ini."}
                            </p>
                            {!isStaff && (
                              <div className="text-xs text-text-muted tabular-nums">
                                Jadwal Fitur:{" "}
                                {hasSchedule
                                  ? `${item.start_date} s/d ${item.end_date}`
                                  : "Mengikuti jadwal project"}
                              </div>
                            )}
                          </div>

                          {isStaff && (
                            <div className="space-y-2 pt-1 border-t border-border/30">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div className="space-y-1">
                                  <label className="block text-xs text-text-muted">
                                    Mulai Fitur
                                  </label>
                                  <Input
                                    type="date"
                                    value={item.start_date || ""}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setDraftRoadmap((prev) =>
                                        prev.map((m, i) => (i === idx ? { ...m, start_date: val } : m))
                                      );
                                    }}
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="block text-xs text-text-muted">
                                    Selesai Fitur
                                  </label>
                                  <Input
                                    type="date"
                                    value={item.end_date || ""}
                                    min={item.start_date || undefined}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setDraftRoadmap((prev) =>
                                        prev.map((m, i) => (i === idx ? { ...m, end_date: val } : m))
                                      );
                                    }}
                                  />
                                </div>
                              </div>

                              <div className="flex justify-end">
                                <Button
                                  type="button"
                                  size="sm"
                                  isLoading={isUpdatingRoadmap}
                                  onClick={() => void handleSaveRoadmapList(draftRoadmap)}
                                  className="min-h-8 cursor-pointer"
                                >
                                  Simpan Jadwal
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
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

      {!isStaff && (
        <Modal
          isOpen={isAddFeatureModalOpen}
          onClose={() => setIsAddFeatureModalOpen(false)}
          title="Tambah Fitur Baru"
          description={`Tambahkan permintaan fitur ke project ${selectedRequest.title}.`}
        >
          <form onSubmit={handleAddProjectFeature} className="space-y-3">
            {newItemError && (
              <p role="alert" className="text-xs text-destructive">
                {newItemError}
              </p>
            )}
            <div className="space-y-1">
              <label htmlFor="ws-modal-feature-title" className="block text-xs font-medium text-foreground">
                Nama Fitur
              </label>
              <Input
                id="ws-modal-feature-title"
                autoFocus
                aria-label="Tambah request di project ini"
                placeholder={`Contoh: Integrasi Notifikasi ${selectedRequest.title}`}
                value={newItemTitle}
                onChange={(e) => {
                  setNewItemTitle(e.target.value);
                  if (newItemError) setNewItemError(null);
                }}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ws-modal-feature-kind" className="block text-xs font-medium text-foreground">
                Kategori
              </label>
              <select
                id="ws-modal-feature-kind"
                aria-label="Kategori fitur baru"
                value={newItemKind}
                onChange={(e) => setNewItemKind(e.target.value as WorkspaceRoadmapKind)}
                className="h-9 w-full rounded-md border border-border bg-surface px-2.5 text-xs text-text cursor-pointer"
              >
                {KIND_OPTIONS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="ws-modal-feature-desc" className="block text-xs font-medium text-foreground">
                Deskripsi Singkat (opsional)
              </label>
              <textarea
                id="ws-modal-feature-desc"
                rows={2}
                aria-label="Deskripsi fitur baru"
                placeholder="Catatan ruang lingkup atau detail fitur..."
                value={newItemDesc}
                onChange={(e) => setNewItemDesc(e.target.value)}
                className="w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-text focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsAddFeatureModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" size="sm" isLoading={isAddingRoadmapItem}>
                Simpan Fitur
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

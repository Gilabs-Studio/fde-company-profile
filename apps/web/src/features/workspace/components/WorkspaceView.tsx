import * as React from "react";
import {
  ArrowUp,
  ChevronDown,
  Download,
  FileArchive,
  GripVertical,
  ImagePlus,
  Loader2,
  PackageCheck,
  Plus,
  X,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { ExpiredAssetCard } from "@/shared/ui/expired-asset-card";
import { MarkdownCollapsible, MarkdownText } from "@/shared/ui/markdown-text";
import { cn } from "@/shared/lib/cn";
import { formatBytes, formatDateID, formatRemainingDaysID } from "@/shared/lib/format";
import { FeatureGanttMini } from "./FeatureGanttMini";
import type { WorkspaceMobilePane } from "../stores/useWorkspaceUIStore";
import type {
  StreamConnectionStatus,
  WorkspaceConfirmEstimateInput,
  WorkspaceMessage,
  WorkspaceMessageAttachment,
  WorkspaceOrgSummary,
  WorkspaceRequestSummary,
  WorkspaceRoadmapItem,
  WorkspaceRoadmapKind,
  WorkspaceThreadSummary,
} from "../types/workspace.types";

export interface CompleteMilestonePayload {
  item: WorkspaceRoadmapItem;
  note?: string;
  proofFile?: File | null;
  postToChat: boolean;
}

export interface DeliverSourceCodePayload {
  requestId: string;
  file: File;
  versionLabel: string;
  note: string;
}

export interface WorkspaceViewProps {
  isStaff: boolean;
  orgs?: WorkspaceOrgSummary[];
  selectedOrgId?: string;
  backHref?: string;
  backLabel?: string;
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
  onSendMessage: (
    body: string,
    attachments?: WorkspaceMessageAttachment[]
  ) => Promise<unknown> | void;
  onUploadChatMedia?: (file: File) => Promise<WorkspaceMessageAttachment>;
  onCompleteMilestone?: (
    requestId: string,
    payload: CompleteMilestonePayload
  ) => Promise<unknown> | void;
  onDeliverSourceCode?: (payload: DeliverSourceCodePayload) => Promise<unknown> | void;
  getAssetContentUrl?: (assetId: string) => string;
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

const KIND_OPTIONS = [
  { value: "feature", label: "Fitur Baru" },
  { value: "improvement", label: "Peningkatan" },
  { value: "integration", label: "Integrasi" },
  { value: "bug", label: "Perbaikan Error" },
  { value: "question", label: "Konsultasi" },
] as const;

const STARTER_PROMPTS = [
  "Bantu tentukan fitur utama dulu",
  "Diskusikan alur aplikasi",
  "Kapan estimasi selesai?",
] as const;

function getStreamMeta(status: StreamConnectionStatus): { label: string; dotClass: string } {
  if (status === "connected") return { label: "Live", dotClass: "bg-success" };
  if (status === "connecting") return { label: "Menghubungkan", dotClass: "bg-warning" };
  return { label: "Sinkron", dotClass: "bg-info" };
}

interface AttachmentMediaViewProps {
  attachment: WorkspaceMessageAttachment;
  url: string;
  onPreviewImage: (url: string, name: string) => void;
}

function AttachmentMediaView({ attachment, url, onPreviewImage }: AttachmentMediaViewProps) {
  const [failed, setFailed] = React.useState(false);
  const isExpired =
    failed ||
    (Boolean(attachment.expires_at) && Date.parse(attachment.expires_at) <= Date.now());
  const isImage = attachment.mime_type.startsWith("image/");

  if (isExpired) {
    return (
      <ExpiredAssetCard
        compact
        originalName={attachment.original_name}
        category={attachment.category}
        expiresAt={attachment.expires_at}
        dbPurgeAt={attachment.db_purge_at}
      />
    );
  }

  if (isImage) {
    return (
      <div className="rounded-xl border border-border/60 bg-surface-sunken overflow-hidden max-w-xs">
        <button
          type="button"
          onClick={() => onPreviewImage(url, attachment.original_name)}
          className="block w-full cursor-pointer group"
        >
          <img
            src={url}
            alt={attachment.original_name}
            loading="lazy"
            onError={() => setFailed(true)}
            className="max-h-52 w-full object-cover group-hover:opacity-95 transition-opacity"
          />
        </button>
        <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs text-muted-foreground border-t border-border/40 bg-surface">
          <span className="truncate">{attachment.original_name}</span>
          <span className="shrink-0 tabular-nums">
            Hapus {formatRemainingDaysID(attachment.expires_at)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface-raised p-2.5 flex items-center justify-between gap-2.5 max-w-sm">
      <div className="flex items-center gap-2 min-w-0">
        <FileArchive className="h-4 w-4 text-info shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <div className="text-xs font-medium text-foreground truncate">
            {attachment.original_name}
          </div>
          <div className="text-xs text-muted-foreground tabular-nums">
            {attachment.version_label ? `${attachment.version_label} • ` : ""}
            {formatBytes(attachment.size_bytes)} • Hapus {formatRemainingDaysID(attachment.expires_at)}
          </div>
        </div>
      </div>
      <a
        href={url}
        download={attachment.original_name}
        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground shrink-0 cursor-pointer"
      >
        <Download className="h-3 w-3" aria-hidden="true" />
        <span>Unduh</span>
      </a>
    </div>
  );
}

export function WorkspaceView({
  isStaff,
  selectedOrgId,
  backHref,
  backLabel,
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
  onUploadChatMedia,
  onCompleteMilestone,
  onDeliverSourceCode,
  getAssetContentUrl = (id) => (isStaff ? `/api/v1/staff/assets/${id}/content` : `/api/v1/assets/${id}/content`),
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
  const [pendingAttachments, setPendingAttachments] = React.useState<WorkspaceMessageAttachment[]>([]);
  const [isUploadingMedia, setIsUploadingMedia] = React.useState(false);

  const [isAddFeatureModalOpen, setIsAddFeatureModalOpen] = React.useState(false);
  const [newItemTitle, setNewItemTitle] = React.useState("");
  const [newItemKind, setNewItemKind] = React.useState<WorkspaceRoadmapKind>("feature");
  const [newItemDesc, setNewItemDesc] = React.useState("");
  const [newItemStartDate, setNewItemStartDate] = React.useState("");
  const [newItemEndDate, setNewItemEndDate] = React.useState("");
  const [newItemError, setNewItemError] = React.useState<string | null>(null);

  const [completingItem, setCompletingItem] = React.useState<WorkspaceRoadmapItem | null>(null);
  const [completionNote, setCompletionNote] = React.useState("");
  const [completionProofFile, setCompletionProofFile] = React.useState<File | null>(null);
  const [completionPostToChat, setCompletionPostToChat] = React.useState(true);
  const [isCompleting, setIsCompleting] = React.useState(false);
  const [completionError, setCompletionError] = React.useState<string | null>(null);

  const [isDeliverModalOpen, setIsDeliverModalOpen] = React.useState(false);
  const [deliverFile, setDeliverFile] = React.useState<File | null>(null);
  const [deliverVersion, setDeliverVersion] = React.useState("");
  const [deliverNote, setDeliverNote] = React.useState("");
  const [deliverError, setDeliverError] = React.useState<string | null>(null);
  const [isDelivering, setIsDelivering] = React.useState(false);

  const [lightboxImage, setLightboxImage] = React.useState<{ url: string; name: string } | null>(null);
  const [failedRefMediaIds, setFailedRefMediaIds] = React.useState<Record<string, boolean>>({});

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
  const chatFileInputRef = React.useRef<HTMLInputElement>(null);
  const completionFileInputRef = React.useRef<HTMLInputElement>(null);
  const deliverFileInputRef = React.useRef<HTMLInputElement>(null);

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
    setPendingAttachments([]);
    setCompletingItem(null);
    setIsDeliverModalOpen(false);
    setFailedRefMediaIds({});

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

  const handleAttachFiles = async (files: File[]) => {
    if (!onUploadChatMedia || files.length === 0) return;
    setIsUploadingMedia(true);
    setComposerError(null);
    try {
      for (const f of files.slice(0, 3)) {
        const uploaded = await onUploadChatMedia(f);
        setPendingAttachments((prev) => [...prev, uploaded]);
      }
    } catch (err) {
      setComposerError(
        err instanceof Error ? err.message : "Gagal mengunggah lampiran media."
      );
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleSend = async (customText?: string) => {
    const raw = typeof customText === "string" ? customText : composerText;
    const trimmed = raw.trim();
    const atts = typeof customText === "string" ? [] : pendingAttachments;

    if (!trimmed && atts.length === 0) {
      setComposerError("Tulis pesan atau lampirkan media terlebih dahulu.");
      return;
    }
    setComposerError(null);
    try {
      await onSendMessage(trimmed, atts.length > 0 ? atts : undefined);
      if (typeof customText !== "string") {
        setComposerText("");
        setPendingAttachments([]);
      }
    } catch {
      // Pertahankan isi input
    }
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (e.nativeEvent.isComposing || e.keyCode === 229) {
        return;
      }
      void handleSend();
    }
  };

  const handleComposerPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (!onUploadChatMedia) return;
    const imageFiles: File[] = [];
    for (const item of Array.from(e.clipboardData.items)) {
      if (item.type.startsWith("image/")) {
        const f = item.getAsFile();
        if (f) imageFiles.push(f);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      void handleAttachFiles(imageFiles);
    }
  };

  const handleAddProjectFeature = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;
    const trimmed = newItemTitle.trim();
    if (trimmed.length < 2) {
      setNewItemError("Nama fitur minimal 2 karakter.");
      return;
    }

    if (isStaff && (newItemStartDate || newItemEndDate)) {
      if (!newItemStartDate || !newItemEndDate) {
        setNewItemError("Isi tanggal mulai dan selesai, atau kosongkan keduanya.");
        return;
      }
      if (newItemEndDate < newItemStartDate) {
        setNewItemError("Tanggal selesai tidak boleh sebelum tanggal mulai.");
        return;
      }
    }

    setNewItemError(null);

    if (onAddRoadmapItem) {
      await onAddRoadmapItem(selectedRequest.id, {
        title: trimmed,
        description: newItemDesc.trim(),
        kind: newItemKind,
        ...(isStaff && newItemStartDate && newItemEndDate
          ? { start_date: newItemStartDate, end_date: newItemEndDate }
          : {}),
      });
      setNewItemTitle("");
      setNewItemDesc("");
      setNewItemKind("feature");
      setNewItemStartDate("");
      setNewItemEndDate("");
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
    const target = draftRoadmap[index];
    if (!target || !isStaff || !selectedRequest) return;

    // When marking an uncompleted item done and onCompleteMilestone is wired, open smooth completion proof flow
    if (!target.done && onCompleteMilestone) {
      setCompletingItem(target);
      setCompletionNote(target.completion_note || "");
      setCompletionProofFile(null);
      setCompletionPostToChat(true);
      setCompletionError(null);
      return;
    }

    const updated = draftRoadmap.map((item, idx) =>
      idx === index ? { ...item, done: !item.done } : item
    );
    setDraftRoadmap(updated);
    if (onUpdateRoadmap) {
      await onUpdateRoadmap(selectedRequest.id, updated);
    }
  };

  const handleSubmitCompletion = async (quickMode: boolean) => {
    if (!selectedRequest || !completingItem) return;
    if (onCompleteMilestone) {
      setIsCompleting(true);
      setCompletionError(null);
      try {
        await onCompleteMilestone(selectedRequest.id, {
          item: completingItem,
          note: quickMode ? "" : completionNote.trim(),
          proofFile: quickMode ? null : completionProofFile,
          postToChat: quickMode ? false : completionPostToChat,
        });
        setCompletingItem(null);
      } catch (err) {
        setCompletionError(
          err instanceof Error ? err.message : "Gagal menyimpan penyelesaian fitur."
        );
      } finally {
        setIsCompleting(false);
      }
      return;
    }
  };

  const handleSubmitDeliverSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !onDeliverSourceCode) return;
    if (!deliverFile) {
      setDeliverError("Pilih file source code (.zip, .tar.gz, atau .pdf).");
      return;
    }
    setIsDelivering(true);
    setDeliverError(null);
    try {
      await onDeliverSourceCode({
        requestId: selectedRequest.id,
        file: deliverFile,
        versionLabel: deliverVersion.trim(),
        note: deliverNote.trim(),
      });
      setIsDeliverModalOpen(false);
      setDeliverFile(null);
      setDeliverVersion("");
      setDeliverNote("");
    } catch (err) {
      setDeliverError(
        err instanceof Error ? err.message : "Gagal mengirim deliverable source code."
      );
    } finally {
      setIsDelivering(false);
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
            Pilih project di sidebar atau buat project baru untuk mulai diskusi bersama tim developer.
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
    selectedRequest.status !== "done" && selectedRequest.status !== "cancelled";
  const doneCount = draftRoadmap.filter((item) => item.done).length;
  const scheduledCount = draftRoadmap.filter(
    (item) => item.done || Boolean(item.start_date && item.end_date)
  ).length;
  const referenceMedia = selectedRequest.reference_media ?? [];
  const resolvedBackHref =
    backHref ?? (isStaff ? (selectedOrgId ? `/clients/${selectedOrgId}` : "/clients") : "/dashboard");
  const resolvedBackLabel = backLabel ?? (isStaff ? "Detail Klien" : "Dashboard");

  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-4">
      {/* Isolated Project Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="space-y-1 min-w-0">
          <nav aria-label="Breadcrumbs" className="breadcrumb-trail text-xs text-muted-foreground">
            <ol>
              <li>
                <Link
                  href={resolvedBackHref}
                  className="hover:text-foreground hover:underline transition-colors cursor-pointer"
                >
                  {resolvedBackLabel}
                </Link>
              </li>
              <li>
                <span aria-current="page" className="tabular-nums text-foreground font-medium">
                  Prioritas #{projectPriorityRank}
                </span>
              </li>
            </ol>
          </nav>

          <h1 className="text-xl font-bold tracking-tight text-foreground truncate">
            {selectedRequest.title}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canAddFeature && onAddRoadmapItem && (
            <Button
              type="button"
              variant={isStaff ? "secondary" : "default"}
              size="sm"
              onClick={() => {
                setNewItemError(null);
                setIsAddFeatureModalOpen(true);
              }}
              className="min-h-[44px] sm:min-h-9 shrink-0"
            >
              <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
              <span>Tambah Fitur</span>
            </Button>
          )}

          {isStaff && onDeliverSourceCode && (
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => {
                setDeliverError(null);
                setIsDeliverModalOpen(true);
              }}
              className="min-h-[44px] sm:min-h-9 shrink-0"
            >
              <PackageCheck className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
              <span>Deliver Source Code</span>
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Tab Switcher */}
      <div
        role="tablist"
        aria-label="Panel Project"
        className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-secondary lg:hidden shrink-0"
      >
        {(
          [
            { id: "roadmap", label: "Daftar Fitur" },
            { id: "chat", label: "Chat" },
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
        {/* LEFT PANE: Pure Markdown Brief, Reference Media, Milestones & Gantt */}
        <section
          aria-label="Request dan Milestone Project"
          className={cn(
            "lg:col-span-6 threads-container p-5 flex flex-col min-h-0 overflow-y-auto space-y-5",
            mobilePane === "chat" && "hidden lg:flex"
          )}
        >
          {/* Project Brief (.md collapsible) & Reference Media */}
          <div className="space-y-3">
            {selectedRequest.description && (
              <MarkdownCollapsible
                content={selectedRequest.description}
                maxChars={240}
                maxLines={5}
              />
            )}

            {referenceMedia.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="text-xs font-medium text-muted-foreground">
                  Media Referensi ({referenceMedia.length})
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {referenceMedia.map((media) => {
                    const url = getAssetContentUrl(media.asset_id);
                    const isExpired =
                      Boolean(failedRefMediaIds[media.asset_id]) ||
                      (Boolean(media.expires_at) && Date.parse(media.expires_at) <= Date.now());
                    if (isExpired) {
                      return (
                        <ExpiredAssetCard
                          key={media.asset_id}
                          compact
                          originalName={media.original_name}
                          category="client_reference"
                          expiresAt={media.expires_at}
                          dbPurgeAt={media.db_purge_at}
                          className="col-span-2 sm:col-span-3"
                        />
                      );
                    }
                    return (
                      <button
                        key={media.asset_id}
                        type="button"
                        onClick={() => setLightboxImage({ url, name: media.original_name })}
                        className="rounded-xl border border-border bg-surface-sunken overflow-hidden text-left group cursor-pointer"
                      >
                        <img
                          src={url}
                          alt={media.original_name}
                          loading="lazy"
                          onError={() =>
                            setFailedRefMediaIds((prev) => ({ ...prev, [media.asset_id]: true }))
                          }
                          className="h-20 w-full object-cover group-hover:opacity-90 transition-opacity"
                        />
                        <div className="px-2 py-1 text-xs text-muted-foreground truncate border-t border-border/50">
                          {media.original_name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {isStaff ? (
              <div className="p-3 rounded-xl border border-border bg-surface-raised flex flex-wrap items-center justify-between gap-2.5 text-xs">
                <div className="font-medium text-foreground tabular-nums">
                  {scheduledCount}/{draftRoadmap.length} fitur terjadwal
                  {selectedRequest.estimated_duration ? ` · ${selectedRequest.estimated_duration}` : ""}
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
                    {(selectedRequest.status === "planned" || selectedRequest.status === "active") && (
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
                    ? `Disetujui Tim Developer${selectedRequest.estimated_duration ? `: ${selectedRequest.estimated_duration}` : ""}`
                    : "Menunggu konfirmasi tim developer"}
                </div>
                {selectedRequest.developer_note && (
                  <MarkdownText content={selectedRequest.developer_note} />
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
              <span className="font-semibold text-foreground">
                Daftar Fitur ({doneCount}/{draftRoadmap.length})
              </span>
              <div className="flex items-center gap-2">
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
                Belum ada fitur di project ini.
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
                        </div>

                        {isStaff && (
                          <span
                            className={cn(
                              "text-xs tabular-nums shrink-0",
                              item.done
                                ? "text-success font-medium"
                                : hasSchedule
                                ? "text-muted-foreground"
                                : "text-warning"
                            )}
                          >
                            {item.done
                              ? "Selesai"
                              : hasSchedule
                              ? `${item.start_date!.slice(5)} s/d ${item.end_date!.slice(5)}`
                              : "Belum dijadwalkan"}
                          </span>
                        )}
                      </div>

                      {isExpanded && (
                        <div className="px-3 pb-3 pt-2 border-t border-border/40 bg-surface/60 space-y-2.5">
                          <div className="space-y-1.5">
                            {item.description?.trim() ? (
                              <MarkdownText content={item.description} />
                            ) : (
                              <p className="text-xs text-text-muted leading-relaxed">
                                Belum ada deskripsi detail untuk fitur ini.
                              </p>
                            )}

                            {item.completion_note && (
                              <div className="p-2.5 rounded-lg bg-success-subtle/60 border border-success/20 space-y-1">
                                <div className="text-xs font-semibold text-success">
                                  Catatan Penyelesaian Developer
                                </div>
                                <MarkdownText content={item.completion_note} />
                              </div>
                            )}

                            {item.proof_asset_id && (
                              <div className="pt-1">
                                <Link
                                  href="/assets"
                                  className="inline-flex items-center gap-1.5 text-xs text-info hover:underline cursor-pointer"
                                >
                                  <span>Lihat Bukti: {item.proof_asset_name || "Media Bukti"}</span>
                                </Link>
                              </div>
                            )}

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

        {/* RIGHT PANE: Dedicated Live Chat FDE with HD Media & Delivery Cards */}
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
                const attachments = msg.attachments ?? [];

                if (!isFde) {
                  return (
                    <div key={msg.id} className="flex flex-col items-end space-y-1.5">
                      {msg.body && (
                        <div className="rounded-3xl rounded-tr-sm px-4 py-2.5 bg-secondary text-foreground text-sm leading-relaxed max-w-md whitespace-pre-wrap">
                          <MarkdownText content={msg.body} className="text-foreground [&_p]:text-foreground [&_p]:text-sm" />
                        </div>
                      )}
                      {attachments.map((att) => (
                        <AttachmentMediaView
                          key={att.asset_id}
                          attachment={att}
                          url={getAssetContentUrl(att.asset_id)}
                          onPreviewImage={(url, name) => setLightboxImage({ url, name })}
                        />
                      ))}
                      <span className="text-xs text-muted-foreground pr-1 tabular-nums">
                        {msg.sender_name} • {formatDateID(msg.created_at)}
                      </span>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        FDE • {msg.sender_name}
                      </span>
                      <span className="tabular-nums">{formatDateID(msg.created_at)}</span>
                    </div>
                    {msg.body && (
                      <div className="text-sm leading-relaxed text-foreground">
                        <MarkdownText content={msg.body} className="[&_p]:text-foreground [&_p]:text-sm" />
                      </div>
                    )}
                    {attachments.map((att) => (
                      <AttachmentMediaView
                        key={att.asset_id}
                        attachment={att}
                        url={getAssetContentUrl(att.asset_id)}
                        onPreviewImage={(url, name) => setLightboxImage({ url, name })}
                      />
                    ))}
                  </div>
                );
              })
            )}
            <div ref={chatBottomRef} />
          </div>

          <form onSubmit={(e) => { e.preventDefault(); void handleSend(); }} className="p-3 pt-1 shrink-0 space-y-2">
            {(composerError || sendError) && (
              <p role="alert" className="text-xs text-destructive px-2">
                {composerError || sendError}
              </p>
            )}

            {pendingAttachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5 px-1">
                {pendingAttachments.map((att) => (
                  <div
                    key={att.asset_id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-surface-raised text-xs text-foreground"
                  >
                    <span className="truncate max-w-44">{att.original_name}</span>
                    <span className="text-muted-foreground tabular-nums">
                      ({formatBytes(att.size_bytes)})
                    </span>
                    <button
                      type="button"
                      aria-label={`Hapus lampiran ${att.original_name}`}
                      onClick={() =>
                        setPendingAttachments((prev) =>
                          prev.filter((a) => a.asset_id !== att.asset_id)
                        )
                      }
                      className="text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-3xl bg-secondary/80 border border-border/60 focus-within:border-border-strong p-2 flex items-end gap-2 transition-colors">
              {onUploadChatMedia && (
                <>
                  <input
                    ref={chatFileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      e.target.value = "";
                      void handleAttachFiles(files);
                    }}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={isUploadingMedia || isSending}
                    onClick={() => chatFileInputRef.current?.click()}
                    aria-label="Lampirkan gambar referensi atau bukti"
                    title="Lampirkan gambar (otomatis kompresi HD & hapus 30 hari)"
                    className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    {isUploadingMedia ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </>
              )}

              <label htmlFor="ws-chat-input" className="sr-only">
                Tulis pesan ke FDE
              </label>
              <textarea
                ref={textareaRef}
                id="ws-chat-input"
                rows={1}
                placeholder={`Tulis pesan atau paste gambar tentang ${selectedRequest.title}...`}
                value={composerText}
                onChange={(e) => {
                  setComposerText(e.target.value);
                  if (composerError) setComposerError(null);
                }}
                onKeyDown={handleComposerKeyDown}
                onPaste={handleComposerPaste}
                disabled={isSending}
                className="flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none border-0 leading-relaxed min-h-9 max-h-32"
              />
              <button
                type="submit"
                disabled={isSending || isUploadingMedia}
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

      {/* Add Feature Modal (Client & Engineer) */}
      {canAddFeature && onAddRoadmapItem && (
        <Modal
          isOpen={isAddFeatureModalOpen}
          onClose={() => setIsAddFeatureModalOpen(false)}
          title="Tambah Fitur"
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
                placeholder="Contoh: Buku Besar, Kasir, Katalog Produk"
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

            {isStaff && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label htmlFor="ws-modal-feature-start" className="block text-xs font-medium text-foreground">
                    Mulai (opsional)
                  </label>
                  <Input
                    id="ws-modal-feature-start"
                    type="date"
                    value={newItemStartDate}
                    onChange={(e) => {
                      setNewItemStartDate(e.target.value);
                      if (newItemError) setNewItemError(null);
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="ws-modal-feature-end" className="block text-xs font-medium text-foreground">
                    Selesai (opsional)
                  </label>
                  <Input
                    id="ws-modal-feature-end"
                    type="date"
                    min={newItemStartDate || undefined}
                    value={newItemEndDate}
                    onChange={(e) => {
                      setNewItemEndDate(e.target.value);
                      if (newItemError) setNewItemError(null);
                    }}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="ws-modal-feature-desc" className="block text-xs font-medium text-foreground">
                Deskripsi Singkat (opsional)
              </label>
              <textarea
                id="ws-modal-feature-desc"
                rows={3}
                aria-label="Deskripsi fitur baru"
                placeholder="Contoh: Bisa catat pemasukan & pengeluaran harian lalu unduh Excel..."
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

      {/* Developer Feature Completion Flow Modal */}
      {isStaff && completingItem && (
        <Modal
          isOpen={Boolean(completingItem)}
          onClose={() => setCompletingItem(null)}
          title={`Selesaikan: ${completingItem.title}`}
        >
          <div
            onPaste={(e) => {
              const imgItem = Array.from(e.clipboardData.items).find((it) =>
                it.type.startsWith("image/")
              );
              const f = imgItem?.getAsFile();
              if (f) setCompletionProofFile(f);
            }}
            className="space-y-3"
          >
            {completionError && (
              <p role="alert" className="p-2 rounded-lg bg-danger-subtle text-destructive text-xs">
                {completionError}
              </p>
            )}

            <div className="space-y-1">
              <label htmlFor="ws-complete-note" className="block text-xs font-medium text-foreground">
                Catatan
              </label>
              <textarea
                id="ws-complete-note"
                rows={3}
                value={completionNote}
                onChange={(e) => setCompletionNote(e.target.value)}
                placeholder="Ringkasan penyelesaian..."
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
              />
            </div>

            <div className="space-y-1">
              <span className="block text-xs font-medium text-foreground">Bukti Gambar</span>
              <input
                ref={completionFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setCompletionProofFile(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => completionFileInputRef.current?.click()}
                className="w-full rounded-xl border border-dashed border-border-strong bg-surface-raised/60 hover:bg-muted/40 p-3 text-center cursor-pointer space-y-1"
              >
                <ImagePlus className="h-5 w-5 mx-auto text-muted-foreground" aria-hidden="true" />
                <div className="text-xs font-medium text-foreground truncate">
                  {completionProofFile
                    ? `${completionProofFile.name} (${formatBytes(completionProofFile.size)})`
                    : "Pilih atau tempel gambar (Ctrl+V)"}
                </div>
              </button>
            </div>

            <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={completionPostToChat}
                onChange={(e) => setCompletionPostToChat(e.target.checked)}
                className="cursor-pointer"
              />
              <span>Kirim ke chat</span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isCompleting}
                onClick={() => void handleSubmitCompletion(true)}
              >
                Lewati Bukti
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isCompleting}
                  onClick={() => setCompletingItem(null)}
                >
                  Batal
                </Button>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  isLoading={isCompleting}
                  onClick={() => void handleSubmitCompletion(false)}
                >
                  Simpan
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Developer Quick Source Code Delivery Modal */}
      {isStaff && onDeliverSourceCode && (
        <Modal
          isOpen={isDeliverModalOpen}
          onClose={() => setIsDeliverModalOpen(false)}
          title={`Deliver Source Code: ${selectedRequest.title}`}
        >
          <form onSubmit={handleSubmitDeliverSource} className="space-y-3">
            {deliverError && (
              <p role="alert" className="p-2 rounded-lg bg-danger-subtle text-destructive text-xs">
                {deliverError}
              </p>
            )}

            <div className="space-y-1">
              <label htmlFor="ws-deliver-version" className="block text-xs font-medium text-foreground">
                Versi
              </label>
              <Input
                id="ws-deliver-version"
                value={deliverVersion}
                onChange={(e) => setDeliverVersion(e.target.value)}
                placeholder="v1.0.0"
              />
            </div>

            <div className="space-y-1">
              <span className="block text-xs font-medium text-foreground">Berkas</span>
              <input
                ref={deliverFileInputRef}
                type="file"
                accept=".zip,.tar.gz,.gz,.pdf"
                onChange={(e) => setDeliverFile(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => deliverFileInputRef.current?.click()}
                className="w-full rounded-xl border border-dashed border-border-strong bg-surface-raised/60 hover:bg-muted/40 p-3 text-center cursor-pointer space-y-1"
              >
                <FileArchive className="h-5 w-5 mx-auto text-muted-foreground" aria-hidden="true" />
                <div className="text-xs font-medium text-foreground truncate">
                  {deliverFile
                    ? `${deliverFile.name} (${formatBytes(deliverFile.size)})`
                    : "Pilih arsip .zip / .tar.gz / .pdf"}
                </div>
              </button>
            </div>

            <div className="space-y-1">
              <label htmlFor="ws-deliver-note" className="block text-xs font-medium text-foreground">
                Catatan
              </label>
              <textarea
                id="ws-deliver-note"
                rows={2}
                value={deliverNote}
                onChange={(e) => setDeliverNote(e.target.value)}
                placeholder="Catatan rilis singkat..."
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-focus-ring resize-y"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isDelivering}
                onClick={() => setIsDeliverModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" size="sm" isLoading={isDelivering}>
                Kirim
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* HD Image Lightbox Modal */}
      <Modal
        isOpen={Boolean(lightboxImage)}
        onClose={() => setLightboxImage(null)}
        title={lightboxImage?.name || "Pratinjau Media"}
      >
        {lightboxImage && (
          <div className="space-y-3">
            <div className="rounded-xl border border-border bg-surface-sunken overflow-hidden flex items-center justify-center max-h-96">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.name}
                className="max-h-96 w-auto max-w-full object-contain"
              />
            </div>
            <div className="flex justify-end gap-2">
              <a
                href={lightboxImage.url}
                download={lightboxImage.name}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Unduh HD</span>
              </a>
              <Button type="button" variant="outline" size="sm" onClick={() => setLightboxImage(null)}>
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

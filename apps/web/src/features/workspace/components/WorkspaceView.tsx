import * as React from "react";
import dynamic from "next/dynamic";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Download,
  Eye,
  FileArchive,
  GripVertical,
  ImagePlus,
  Loader2,
  PackageCheck,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  X,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { ExpiredAssetCard } from "@/shared/ui/expired-asset-card";
import { FileUploadPreview } from "@/shared/ui/file-preview";
import { MarkdownCollapsible, MarkdownText } from "@/shared/ui/markdown-text";
import { cn } from "@/shared/lib/cn";
import { formatBytes, formatDateID, formatRemainingDaysID } from "@/shared/lib/format";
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

const FeatureGanttMini = dynamic(
  () => import("./FeatureGanttMini").then((m) => m.FeatureGanttMini),
  {
    ssr: false,
    loading: () => <Skeleton className="h-48 w-full rounded-xl" />,
  }
);

export interface CompleteMilestonePayload {
  item: WorkspaceRoadmapItem;
  note?: string;
  proofFile?: File | null;
  postToChat: boolean;
}

export interface DeliverSourceCodePayload {
  requestId: string;
  file: File;
  proofFile?: File | null;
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
  return { label: "Menyambungkan ulang", dotClass: "bg-warning" };
}

function getJakartaDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function formatChatDayDivider(iso: string): string {
  const key = getJakartaDateKey(iso);
  if (!key) return "";
  const now = new Date();
  const todayKey = getJakartaDateKey(now.toISOString());
  const yesterday = new Date(now.getTime() - 86_400_000);
  const yesterdayKey = getJakartaDateKey(yesterday.toISOString());
  if (key === todayKey) return "Hari ini";
  if (key === yesterdayKey) return "Kemarin";
  return formatDateID(iso);
}

function formatChatTimeID(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(d);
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
      <div className="rounded-xl border border-border/70 bg-surface-sunken overflow-hidden max-w-xs">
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
            className="max-h-56 w-full object-cover group-hover:opacity-95 transition-opacity"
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
            {attachment.version_label ? `${attachment.version_label} · ` : ""}
            {formatBytes(attachment.size_bytes)} · Hapus {formatRemainingDaysID(attachment.expires_at)}
          </div>
        </div>
      </div>
      <a
        href={url}
        download={attachment.original_name}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-xs font-medium text-foreground shrink-0 cursor-pointer"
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
  const [isComposerDragOver, setIsComposerDragOver] = React.useState(false);

  const [isChatCollapsed, setIsChatCollapsed] = React.useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = React.useState(false);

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
  const [deliverProofFile, setDeliverProofFile] = React.useState<File | null>(null);
  const [deliverVersion, setDeliverVersion] = React.useState("");
  const [deliverNote, setDeliverNote] = React.useState("");
  const [deliverError, setDeliverError] = React.useState<string | null>(null);
  const [isDelivering, setIsDelivering] = React.useState(false);
  const [isDeliverDragOver, setIsDeliverDragOver] = React.useState(false);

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

  const chatScrollRef = React.useRef<HTMLDivElement>(null);
  const chatBottomRef = React.useRef<HTMLDivElement>(null);
  const isNearBottomRef = React.useRef(true);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const chatFileInputRef = React.useRef<HTMLInputElement>(null);
  const completionFileInputRef = React.useRef<HTMLInputElement>(null);
  const deliverFileInputRef = React.useRef<HTMLInputElement>(null);
  const deliverProofInputRef = React.useRef<HTMLInputElement>(null);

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
    setDeliverFile(null);
    setDeliverProofFile(null);
    setFailedRefMediaIds({});
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);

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
    if (isNearBottomRef.current) {
      chatBottomRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
    }
  }, [messages.length, activeChannel]);

  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    if (typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("field-sizing", "content")) {
      return;
    }
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [composerText]);

  const handleChatScroll = () => {
    const container = chatScrollRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    const nearBottom = distanceFromBottom < 120;
    isNearBottomRef.current = nearBottom;
    setShowScrollToBottom(!nearBottom);
  };

  const scrollToLatest = () => {
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);
    chatBottomRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
  };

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
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);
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
        proofFile: deliverProofFile,
        versionLabel: deliverVersion.trim(),
        note: deliverNote.trim(),
      });
      setIsDeliverModalOpen(false);
      setDeliverFile(null);
      setDeliverProofFile(null);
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
      <div className="flex flex-col flex-1 min-h-0 space-y-4 py-2" aria-busy="true" aria-label="Memuat workspace">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-36 rounded" />
            <Skeleton className="h-7 w-60 rounded-lg" />
          </div>
          <Skeleton className="h-9 w-32 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
          <div className="lg:col-span-7 xl:col-span-8 threads-container p-5 space-y-3">
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
          <div className="lg:col-span-5 xl:col-span-4 threads-container p-4 flex flex-col justify-between min-h-96">
            <Skeleton className="h-5 w-44 rounded" />
            <div className="space-y-4 my-auto">
              <Skeleton className="h-14 w-3/4 rounded-2xl" />
              <Skeleton className="h-11 w-2/3 ml-auto rounded-2xl" />
            </div>
            <Skeleton className="h-14 w-full rounded-2xl" />
          </div>
        </div>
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
    <>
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

            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-foreground truncate">
                {selectedRequest.title}
              </h1>
              {selectedRequest.status === "in_review" && (
                <StatusBadge status="in_review" />
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsChatCollapsed((prev) => !prev)}
              aria-expanded={!isChatCollapsed}
              aria-controls="ws-chat-panel"
              className="hidden lg:inline-flex min-h-9"
            >
              {isChatCollapsed ? (
                <>
                  <PanelRightOpen className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  <span>Buka Chat</span>
                </>
              ) : (
                <>
                  <PanelRightClose className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  <span>Tutup Chat</span>
                </>
              )}
            </Button>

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
                  setDeliverFile(null);
                  setDeliverProofFile(null);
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
              { id: "chat", label: "Diskusi" },
            ] as const
          ).map((tab) => {
            const active = tab.id === "chat" ? mobilePane === "chat" : mobilePane !== "chat";
            const showReviewDot =
              tab.id === "roadmap" && !isStaff && selectedRequest.status === "in_review";
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  if (tab.id === "chat") setIsChatCollapsed(false);
                  onSelectMobilePane(tab.id);
                }}
                className={cn(
                  "min-h-[44px] rounded-lg text-xs font-medium transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5",
                  active
                    ? "bg-surface-raised text-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                {showReviewDot && (
                  <span className="h-2 w-2 rounded-full bg-warning shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Split Workspace: Daftar Fitur (Primary) + Collapsible Chat Panel */}
        <div
          data-testid="workspace-split-grid"
          data-chat-collapsed={isChatCollapsed ? "true" : "false"}
          className="workspace-split-grid flex-1 min-h-0"
        >
          {/* LEFT PANE (PRIMARY): Pure Markdown Brief, Reference Media, Review Callout, Milestones & Gantt */}
          <section
            aria-label="Request dan Milestone Project"
            className={cn(
              "min-w-0 threads-container p-5 flex flex-col min-h-0 overflow-y-auto space-y-5",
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
                  <div className="space-y-0.5">
                    <div className="font-medium text-foreground tabular-nums">
                      {scheduledCount}/{draftRoadmap.length} fitur terjadwal
                      {selectedRequest.estimated_duration ? ` · ${selectedRequest.estimated_duration}` : ""}
                    </div>
                    {selectedRequest.status === "in_review" && (
                      <div className="text-warning font-medium">
                        Menunggu review klien
                      </div>
                    )}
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
              ) : selectedRequest.status === "in_review" ? (
                <div className="p-3.5 rounded-xl border border-warning/40 bg-warning-subtle text-xs space-y-2.5">
                  <div className="flex items-start gap-2">
                    <Eye className="h-4 w-4 text-warning shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-0.5">
                      <div className="font-semibold text-foreground">
                        Hasil Pengerjaan Siap Direview
                      </div>
                      <p className="text-muted-foreground">
                        Tim developer telah mengirimkan hasil pengerjaan. Silakan periksa bukti fitur dan setujui atau ajukan revisi.
                      </p>
                    </div>
                  </div>
                  {selectedRequest.developer_note && (
                    <MarkdownText content={selectedRequest.developer_note} />
                  )}
                  {onTransitionStatus && (
                    <div className="space-y-2 pt-0.5">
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
                          className="p-2.5 rounded-xl bg-surface-raised border border-border space-y-2"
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
                          "cv-auto-item rounded-xl border text-xs overflow-hidden transition-colors",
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

          {/* RIGHT PANE (COLLAPSIBLE): ChatGPT-Style Conversation Stream */}
          <section
            id="ws-chat-panel"
            aria-label={`Diskusi ${selectedRequest.title}`}
            aria-hidden={isChatCollapsed || undefined}
            inert={isChatCollapsed ? true : undefined}
            onDragOver={(e) => {
              if (!onUploadChatMedia) return;
              e.preventDefault();
              setIsComposerDragOver(true);
            }}
            onDragLeave={() => setIsComposerDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsComposerDragOver(false);
              if (!onUploadChatMedia) return;
              const imageFiles = Array.from(e.dataTransfer.files ?? []).filter((f) =>
                f.type.startsWith("image/")
              );
              if (imageFiles.length > 0) {
                void handleAttachFiles(imageFiles);
              }
            }}
            className={cn(
              "workspace-chat-pane threads-container flex flex-col min-h-0 overflow-hidden bg-background relative",
              mobilePane !== "chat" && "hidden lg:flex"
            )}
          >
            {/* Thread Header */}
            <header className="px-4 py-3 border-b border-border/50 flex items-center justify-between gap-2 shrink-0 bg-surface">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-semibold text-foreground truncate">
                  Diskusi {selectedRequest.title}
                </span>
              </div>
              <span className="text-xs text-muted-foreground flex items-center gap-1.5 shrink-0">
                <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", streamMeta.dotClass)} />
                <span>{streamMeta.label}</span>
              </span>
            </header>

            {/* Message Feed (Centered Reading Column, ChatGPT Pattern) */}
            <div
              ref={chatScrollRef}
              onScroll={handleChatScroll}
              className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-5"
            >
              <div className="max-w-3xl mx-auto w-full space-y-5">
                {isLoadingMessages ? (
                  <div className="space-y-5" aria-busy="true" aria-label="Memuat percakapan">
                    <div className="flex items-start gap-3">
                      <Skeleton className="h-7 w-7 rounded-full shrink-0" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-3 w-28 rounded" />
                        <Skeleton className="h-14 w-3/4 rounded-2xl" />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Skeleton className="h-11 w-2/3 rounded-2xl" />
                    </div>
                    <div className="flex items-start gap-3">
                      <Skeleton className="h-7 w-7 rounded-full shrink-0" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-3 w-32 rounded" />
                        <Skeleton className="h-20 w-4/5 rounded-2xl" />
                      </div>
                    </div>
                  </div>
                ) : isMessagesError ? (
                  <div className="p-8 text-center space-y-3">
                    <p className="text-xs text-destructive">Gagal memuat diskusi.</p>
                    <Button type="button" variant="secondary" size="sm" onClick={onRetryMessages}>
                      Coba Lagi
                    </Button>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="min-h-64 flex flex-col items-center justify-center text-center space-y-4 py-10">
                    <div className="space-y-1">
                      <h2 className="text-base font-semibold text-foreground">
                        Diskusi {selectedRequest.title}
                      </h2>
                      <p className="text-xs text-muted-foreground max-w-md">
                        Tanyakan progres, kirim referensi gambar, atau diskusikan detail teknis bersama tim {isStaff ? "klien" : "developer"}.
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2">
                      {STARTER_PROMPTS.map((starter) => (
                        <button
                          key={starter}
                          type="button"
                          onClick={() => void handleSend(starter)}
                          className="rounded-full border border-border bg-surface-raised hover:bg-secondary text-xs px-3.5 py-2 text-foreground transition-colors cursor-pointer"
                        >
                          {starter}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const isOwnMessage = isStaff
                      ? msg.sender_role === "staff"
                      : msg.sender_role === "client";
                    const attachments = msg.attachments ?? [];

                    const prevMsg = idx > 0 ? messages[idx - 1] : null;
                    const currentDay = getJakartaDateKey(msg.created_at);
                    const prevDay = prevMsg ? getJakartaDateKey(prevMsg.created_at) : "";
                    const showDateDivider = idx === 0 || currentDay !== prevDay;
                    const dayLabel = formatChatDayDivider(msg.created_at);

                    const sameSenderAsPrev =
                      Boolean(prevMsg) &&
                      !showDateDivider &&
                      prevMsg?.sender_role === msg.sender_role &&
                      prevMsg?.sender_name === msg.sender_name &&
                      Math.abs(
                        Date.parse(msg.created_at) - Date.parse(prevMsg?.created_at || "")
                      ) < 180_000;

                    return (
                      <React.Fragment key={msg.id}>
                        {showDateDivider && dayLabel && (
                          <div className="flex items-center justify-center py-1">
                            <span className="px-3 py-1 rounded-full bg-secondary/70 text-xs text-muted-foreground font-medium">
                              {dayLabel}
                            </span>
                          </div>
                        )}

                        {isOwnMessage ? (
                          <div className="flex flex-col items-end space-y-1.5">
                            {msg.body && (
                              <div className="rounded-2xl rounded-tr-sm px-4 py-2.5 bg-secondary text-foreground text-sm leading-relaxed max-w-lg whitespace-pre-wrap">
                                <MarkdownText
                                  content={msg.body}
                                  className="text-foreground [&_p]:text-foreground [&_p]:text-sm"
                                />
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
                              Anda · {formatChatTimeID(msg.created_at)}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-start gap-3">
                            {sameSenderAsPrev ? (
                              <div className="w-7 shrink-0" aria-hidden="true" />
                            ) : (
                              <Avatar name={msg.sender_name} size="sm" className="mt-0.5 shrink-0" />
                            )}
                            <div className="flex-1 min-w-0 space-y-1.5">
                              {!sameSenderAsPrev && (
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="font-semibold text-foreground">
                                    {msg.sender_name}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-secondary text-muted-foreground text-xs font-medium">
                                    {msg.sender_role === "staff" ? "FDE" : "Klien"}
                                  </span>
                                  <span className="text-muted-foreground tabular-nums">
                                    {formatChatTimeID(msg.created_at)}
                                  </span>
                                </div>
                              )}
                              {msg.body && (
                                <div className="text-sm leading-relaxed text-foreground max-w-2xl">
                                  <MarkdownText
                                    content={msg.body}
                                    className="[&_p]:text-foreground [&_p]:text-sm"
                                  />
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
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
                <div ref={chatBottomRef} />
              </div>

              {showScrollToBottom && messages.length > 0 && (
                <div className="sticky bottom-3 flex justify-center pointer-events-none">
                  <button
                    type="button"
                    onClick={scrollToLatest}
                    aria-label="Ke pesan terbaru"
                    className="pointer-events-auto h-9 w-9 rounded-full bg-popover border border-border shadow-lg text-foreground hover:bg-secondary flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            {/* ChatGPT-Style Centered Composer */}
            <div className="px-4 sm:px-6 pb-4 pt-2 shrink-0 bg-background border-t border-border/30">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSend();
                }}
                className="max-w-3xl mx-auto w-full space-y-2"
              >
                {(composerError || sendError) && (
                  <p role="alert" className="text-xs text-destructive px-2">
                    {composerError || sendError}
                  </p>
                )}

                <div
                  className={cn(
                    "rounded-2xl bg-surface-raised border p-2.5 space-y-2 transition-colors shadow-sm",
                    isComposerDragOver
                      ? "border-primary ring-2 ring-focus-ring"
                      : "border-border focus-within:border-border-strong"
                  )}
                >
                  {(pendingAttachments.length > 0 || isUploadingMedia) && (
                    <div className="flex flex-wrap gap-2 px-1 pt-0.5">
                      {pendingAttachments.map((att) => {
                        const attUrl = getAssetContentUrl(att.asset_id);
                        const isImg = att.mime_type.startsWith("image/");
                        return (
                          <div
                            key={att.asset_id}
                            className="relative group rounded-xl border border-border bg-surface-sunken overflow-hidden flex items-center gap-2 pr-7"
                          >
                            {isImg ? (
                              <button
                                type="button"
                                onClick={() => setLightboxImage({ url: attUrl, name: att.original_name })}
                                className="h-14 w-14 shrink-0 overflow-hidden bg-surface-sunken cursor-pointer"
                                aria-label={`Pratinjau ${att.original_name}`}
                              >
                                <img
                                  src={attUrl}
                                  alt={att.original_name}
                                  className="h-14 w-14 object-cover"
                                />
                              </button>
                            ) : (
                              <div className="h-14 w-12 shrink-0 flex items-center justify-center bg-secondary text-info">
                                <FileArchive className="h-4 w-4" aria-hidden="true" />
                              </div>
                            )}
                            <div className="py-1.5 min-w-0 max-w-36 text-xs">
                              <div className="font-medium text-foreground truncate">
                                {att.original_name}
                              </div>
                              <div className="text-muted-foreground tabular-nums">
                                {formatBytes(att.size_bytes)}
                              </div>
                            </div>
                            <button
                              type="button"
                              aria-label={`Hapus lampiran ${att.original_name}`}
                              onClick={() =>
                                setPendingAttachments((prev) =>
                                  prev.filter((a) => a.asset_id !== att.asset_id)
                                )
                              }
                              className="absolute top-1 right-1 h-6 w-6 rounded-full bg-popover/90 border border-border text-muted-foreground hover:text-destructive flex items-center justify-center cursor-pointer"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                      {isUploadingMedia && (
                        <div className="h-14 w-28 rounded-xl border border-dashed border-border bg-surface-sunken flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          <span>Mengunggah...</span>
                        </div>
                      )}
                    </div>
                  )}

                  <label htmlFor="ws-chat-input" className="sr-only">
                    Tulis pesan ke {isStaff ? "klien" : "FDE"}
                  </label>
                  <textarea
                    ref={textareaRef}
                    id="ws-chat-input"
                    rows={1}
                    placeholder={`Kirim pesan atau tempel gambar untuk ${selectedRequest.title}...`}
                    value={composerText}
                    onChange={(e) => {
                      setComposerText(e.target.value);
                      if (composerError) setComposerError(null);
                    }}
                    onKeyDown={handleComposerKeyDown}
                    onPaste={handleComposerPaste}
                    disabled={isSending}
                    className="chat-composer-textarea resize-none bg-transparent px-1.5 py-1 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none border-0 leading-relaxed"
                  />

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-2">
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
                            className="min-h-[44px] min-w-11 sm:min-h-8 sm:min-w-8 px-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary inline-flex items-center gap-1.5 text-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                          >
                            {isUploadingMedia ? (
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <ImagePlus className="h-4 w-4" aria-hidden="true" />
                            )}
                            <span className="hidden sm:inline">Gambar</span>
                          </button>
                        </>
                      )}
                      <span className="hidden sm:inline text-xs text-muted-foreground">
                        Enter kirim · Shift+Enter baris baru
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={isSending || isUploadingMedia}
                      aria-label="Kirim pesan"
                      className="min-h-[44px] min-w-11 sm:min-h-9 sm:min-w-9 h-9 w-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {isSending ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </section>
        </div>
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

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-foreground">Bukti Gambar</span>
              <input
                ref={completionFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  setCompletionProofFile(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
                className="sr-only"
              />
              {completionProofFile ? (
                <FileUploadPreview
                  file={completionProofFile}
                  onReplace={() => completionFileInputRef.current?.click()}
                  onRemove={() => setCompletionProofFile(null)}
                  onZoomImage={(url, name) => setLightboxImage({ url, name })}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => completionFileInputRef.current?.click()}
                  className="w-full rounded-xl border border-dashed border-border-strong bg-surface-raised/60 hover:bg-muted/40 p-4 text-center cursor-pointer space-y-1"
                >
                  <ImagePlus className="h-5 w-5 mx-auto text-muted-foreground" aria-hidden="true" />
                  <div className="text-xs font-medium text-foreground">
                    Pilih atau tempel gambar bukti (Ctrl+V)
                  </div>
                </button>
              )}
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
          <form
            onSubmit={handleSubmitDeliverSource}
            onPaste={(e) => {
              const imgItem = Array.from(e.clipboardData.items).find((it) =>
                it.type.startsWith("image/")
              );
              const f = imgItem?.getAsFile();
              if (f) setDeliverProofFile(f);
            }}
            className="space-y-3"
          >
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

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-foreground">Berkas Source Code</span>
              <input
                ref={deliverFileInputRef}
                type="file"
                accept=".zip,.tar.gz,.gz,.pdf"
                onChange={(e) => {
                  setDeliverFile(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
                className="sr-only"
              />
              {deliverFile ? (
                <FileUploadPreview
                  file={deliverFile}
                  onReplace={() => deliverFileInputRef.current?.click()}
                  onRemove={() => setDeliverFile(null)}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => deliverFileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDeliverDragOver(true);
                  }}
                  onDragLeave={() => setIsDeliverDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDeliverDragOver(false);
                    const f = e.dataTransfer.files?.[0] ?? null;
                    if (f) setDeliverFile(f);
                  }}
                  className={cn(
                    "w-full rounded-xl border border-dashed bg-surface-raised/60 hover:bg-muted/40 p-4 text-center cursor-pointer space-y-1 transition-colors",
                    isDeliverDragOver ? "border-primary bg-muted/60" : "border-border-strong"
                  )}
                >
                  <FileArchive className="h-5 w-5 mx-auto text-muted-foreground" aria-hidden="true" />
                  <div className="text-xs font-medium text-foreground">
                    Pilih atau jatuhkan arsip .zip / .tar.gz / .pdf
                  </div>
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-foreground">
                Screenshot / Bukti Gambar (opsional)
              </span>
              <input
                ref={deliverProofInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  setDeliverProofFile(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
                className="sr-only"
              />
              {deliverProofFile ? (
                <FileUploadPreview
                  file={deliverProofFile}
                  compact
                  onReplace={() => deliverProofInputRef.current?.click()}
                  onRemove={() => setDeliverProofFile(null)}
                  onZoomImage={(url, name) => setLightboxImage({ url, name })}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => deliverProofInputRef.current?.click()}
                  className="w-full rounded-xl border border-dashed border-border bg-surface-raised/40 hover:bg-muted/40 p-3 text-center cursor-pointer flex items-center justify-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <span>Tambahkan screenshot bukti (atau tempel Ctrl+V)</span>
                </button>
              )}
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
    </>
  );
}

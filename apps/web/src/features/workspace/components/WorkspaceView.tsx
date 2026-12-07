import * as React from "react";
import dynamic from "next/dynamic";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Download,
  ExternalLink,
  FileArchive,
  FilePenLine,
  FileText,
  FolderOpen,
  GripVertical,
  ImageOff,
  ImagePlus,
  Link2,
  Loader2,
  MessageSquare,
  PackageCheck,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Pencil,
  Play,
  Plus,
  Rocket,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { ExpiredAssetCard } from "@/shared/ui/expired-asset-card";
import { FileUploadPreview } from "@/shared/ui/file-preview";
import { MarkdownCollapsible, MarkdownText } from "@/shared/ui/markdown-text";
import { cn } from "@/shared/lib/cn";
import { formatBytes, formatDateID, formatRemainingDaysID } from "@/shared/lib/format";
import { computeTodaySlotSummary } from "@/shared/lib/slotCapacity";
import { ProjectBriefMeta, SlotUsageBadge } from "@/shared/ui";
import type { WorkspaceMobilePane } from "../stores/useWorkspaceUIStore";
import type {
  StreamConnectionStatus,
  WorkspaceChangeRequestItem,
  WorkspaceConfirmEstimateInput,
  WorkspaceCreateChangePayload,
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
  activeSlotLimit?: number;
  planName?: string;
  messages: WorkspaceMessage[];
  isLoadingMessages: boolean;
  isMessagesError: boolean;
  hasMoreMessages?: boolean;
  isLoadingOlderMessages?: boolean;
  onLoadOlderMessages?: () => Promise<unknown> | void;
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
  onMarkRoadmapItemsRead?: (requestId: string, itemIds?: string[]) => Promise<unknown> | void;
  onTransitionStatus?: (requestId: string, toStatus: string, notes?: string) => Promise<unknown> | void;
  isTransitioning?: boolean;
  transitionError?: string | null;
  changeRequests?: WorkspaceChangeRequestItem[];
  onEditProject?: (
    requestId: string,
    payload: { title: string; description: string; expected_version?: number }
  ) => Promise<unknown> | void;
  onCancelProject?: (requestId: string) => Promise<unknown> | void;
  onEditFeature?: (
    requestId: string,
    itemId: string,
    payload: { title: string; description: string; kind: WorkspaceRoadmapKind; expected_version?: number }
  ) => Promise<unknown> | void;
  onDeleteFeature?: (requestId: string, itemId: string) => Promise<unknown> | void;
  onToggleFeatureInProgress?: (
    requestId: string,
    itemId: string,
    nextStatus: "in_progress" | "queued"
  ) => Promise<unknown> | void;
  onSubmitChangeRequest?: (
    requestId: string,
    payload: WorkspaceCreateChangePayload
  ) => Promise<unknown> | void;
  onWithdrawChangeRequest?: (requestId: string, crId: string) => Promise<unknown> | void;
  onReviewChangeRequest?: (
    crId: string,
    decision: "approved" | "rejected",
    note?: string
  ) => Promise<unknown> | void;
  isMutatingChange?: boolean;
  changeError?: string | null;
  deployStatus?: string;
  onRequestDeploy?: () => void;
  onOpenApps?: () => void;
}

const KIND_OPTIONS = [
  { value: "feature", label: "Fitur Baru" },
  { value: "improvement", label: "Peningkatan" },
  { value: "integration", label: "Integrasi" },
  { value: "bug", label: "Perbaikan Error" },
  { value: "question", label: "Konsultasi" },
] as const;

const CHAT_COLLAPSED_STORAGE_KEY = "gilabs.workspace.chatCollapsed";

const STARTER_PROMPTS = [
  "Bantu tentukan fitur utama dulu",
  "Diskusikan alur aplikasi",
  "Kapan estimasi selesai?",
] as const;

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
          <ProgressiveImage
            src={url}
            alt={attachment.original_name}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            wrapperClassName="max-h-56 w-full"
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
  requests,
  selectedRequest,
  projectPriorityRank = 1,
  activeSlotLimit = 0,
  planName,
  messages,
  isLoadingMessages,
  isMessagesError,
  hasMoreMessages = false,
  isLoadingOlderMessages = false,
  onLoadOlderMessages,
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
  onMarkRoadmapItemsRead,
  onTransitionStatus,
  isTransitioning = false,
  transitionError,
  changeRequests = [],
  onEditProject,
  onCancelProject,
  onEditFeature,
  onDeleteFeature,
  onToggleFeatureInProgress,
  onSubmitChangeRequest,
  onWithdrawChangeRequest,
  onReviewChangeRequest,
  isMutatingChange = false,
  changeError,
  deployStatus,
  onRequestDeploy,
  onOpenApps,
}: WorkspaceViewProps) {
  const [composerText, setComposerText] = React.useState("");
  const [composerError, setComposerError] = React.useState<string | null>(null);
  const [pendingAttachments, setPendingAttachments] = React.useState<WorkspaceMessageAttachment[]>([]);
  const [isUploadingMedia, setIsUploadingMedia] = React.useState(false);
  const [isComposerDragOver, setIsComposerDragOver] = React.useState(false);

  const [isChatCollapsed, setIsChatCollapsedState] = React.useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = React.useState(false);

  const setIsChatCollapsed = React.useCallback((next: boolean | ((prev: boolean) => boolean)) => {
    setIsChatCollapsedState((prev) => {
      const resolved = typeof next === "function" ? next(prev) : next;
      try {
        if (typeof window !== "undefined") {
          window.localStorage.setItem(CHAT_COLLAPSED_STORAGE_KEY, String(resolved));
        }
      } catch {
        // Ignore storage write errors
      }
      return resolved;
    });
  }, []);

  React.useEffect(() => {
    try {
      const stored = window.localStorage.getItem(CHAT_COLLAPSED_STORAGE_KEY);
      if (stored === "true") {
        setIsChatCollapsedState(true);
      } else if (stored === "false") {
        setIsChatCollapsedState(false);
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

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

  // Edit / Cancel / Change Request local states
  const [isEditProjectOpen, setIsEditProjectOpen] = React.useState(false);
  const [editProjectTitle, setEditProjectTitle] = React.useState("");
  const [editProjectDesc, setEditProjectDesc] = React.useState("");
  const [editProjectErr, setEditProjectErr] = React.useState<string | null>(null);

  const [isCancelProjectOpen, setIsCancelProjectOpen] = React.useState(false);

  const [editingFeature, setEditingFeature] = React.useState<WorkspaceRoadmapItem | null>(null);
  const [editFeatTitle, setEditFeatTitle] = React.useState("");
  const [editFeatKind, setEditFeatKind] = React.useState<WorkspaceRoadmapKind>("feature");
  const [editFeatDesc, setEditFeatDesc] = React.useState("");
  const [editFeatErr, setEditFeatErr] = React.useState<string | null>(null);

  const [changeModalTarget, setChangeModalTarget] = React.useState<
    | { type: "project" }
    | { type: "feature"; item: WorkspaceRoadmapItem }
    | null
  >(null);
  const [crAction, setCrAction] = React.useState<"edit" | "remove" | "cancel">("edit");
  const [crTitle, setCrTitle] = React.useState("");
  const [crDesc, setCrDesc] = React.useState("");
  const [crKind, setCrKind] = React.useState<WorkspaceRoadmapKind>("feature");
  const [crReason, setCrReason] = React.useState("");
  const [crErr, setCrErr] = React.useState<string | null>(null);
  const [failedRefMediaIds, setFailedRefMediaIds] = React.useState<Record<string, boolean>>({});

  const [draggingIdx, setDraggingIdx] = React.useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = React.useState<number | null>(null);
  const [expandedItemKey, setExpandedItemKey] = React.useState<string | null>(null);
  const [roadmapViewMode, setRoadmapViewMode] = React.useState<"list" | "gantt">("list");
  const [scheduleSavedMsg, setScheduleSavedMsg] = React.useState<string | null>(null);
  const [locallyViewingReadIds, setLocallyViewingReadIds] = React.useState<Set<string>>(
    () => new Set()
  );
  const [featureSearch, setFeatureSearch] = React.useState("");
  const [activeVisibleLimit, setActiveVisibleLimit] = React.useState(20);
  const [archiveVisibleLimit, setArchiveVisibleLimit] = React.useState(15);

  const [draftRoadmap, setDraftRoadmap] = React.useState<WorkspaceRoadmapItem[]>([]);
  const [dismissedDeployPrompt, setDismissedDeployPrompt] = React.useState(false);

  const chatScrollRef = React.useRef<HTMLDivElement>(null);
  const chatBottomRef = React.useRef<HTMLDivElement>(null);
  const isNearBottomRef = React.useRef(true);
  const prevNewestMsgIdRef = React.useRef<string>("");
  const prevChannelRef = React.useRef<string>(activeChannel);
  const hasInitializedChannelRef = React.useRef<boolean>(false);
  const prependAnchorRef = React.useRef<{
    prevScrollHeight: number;
    prevScrollTop: number;
    firstId: string;
  } | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const chatFileInputRef = React.useRef<HTMLInputElement>(null);
  const completionFileInputRef = React.useRef<HTMLInputElement>(null);
  const deliverFileInputRef = React.useRef<HTMLInputElement>(null);
  const deliverProofInputRef = React.useRef<HTMLInputElement>(null);
  const ganttDebounceTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const roadmapSaveInFlightRef = React.useRef(false);
  const queuedRoadmapSaveRef = React.useRef<{
    requestId: string;
    items: WorkspaceRoadmapItem[];
  } | null>(null);
  const activeRequestIdRef = React.useRef<string>(selectedRequest?.id ?? "");
  activeRequestIdRef.current = selectedRequest?.id ?? "";

  React.useEffect(() => {
    return () => {
      if (ganttDebounceTimerRef.current) {
        clearTimeout(ganttDebounceTimerRef.current);
        ganttDebounceTimerRef.current = null;
      }
      queuedRoadmapSaveRef.current = null;
    };
  }, [selectedRequest?.id]);

  React.useEffect(() => {
    setScheduleSavedMsg(null);
    setDismissedDeployPrompt(false);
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
    setLocallyViewingReadIds(new Set());
    setFeatureSearch("");
    setActiveVisibleLimit(20);
    setArchiveVisibleLimit(15);
    setExpandedItemKey(null);
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);

    const hasPendingLocalGanttEdit =
      Boolean(ganttDebounceTimerRef.current) ||
      roadmapSaveInFlightRef.current ||
      Boolean(queuedRoadmapSaveRef.current);

    if (selectedRequest) {
      if (!hasPendingLocalGanttEdit) {
        setDraftRoadmap(selectedRequest.roadmap_items ? [...selectedRequest.roadmap_items] : []);
      }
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

  React.useLayoutEffect(() => {
    const anchor = prependAnchorRef.current;
    const container = chatScrollRef.current;
    if (!anchor || !container) return;
    const currentFirstId = messages[0]?.id ?? "";
    if (currentFirstId !== anchor.firstId) {
      container.scrollTop =
        container.scrollHeight - anchor.prevScrollHeight + anchor.prevScrollTop;
      prependAnchorRef.current = null;
    }
  }, [messages]);

  const scrollChatToBottom = React.useCallback((behavior: ScrollBehavior = "smooth") => {
    const container = chatScrollRef.current;
    if (!container) return;
    if (typeof container.scrollTo === "function") {
      container.scrollTo({ top: container.scrollHeight, behavior });
    } else {
      container.scrollTop = container.scrollHeight;
    }
  }, []);

  React.useEffect(() => {
    const newestId = messages[messages.length - 1]?.id ?? "";
    const channelChanged = prevChannelRef.current !== activeChannel;
    if (channelChanged) {
      prevChannelRef.current = activeChannel;
      prevNewestMsgIdRef.current = newestId;
      hasInitializedChannelRef.current = !isLoadingMessages;
      isNearBottomRef.current = true;
      if (!isChatCollapsed) {
        scrollChatToBottom("auto");
      }
      return;
    }

    if (!hasInitializedChannelRef.current) {
      if (!isLoadingMessages) {
        hasInitializedChannelRef.current = true;
        prevNewestMsgIdRef.current = newestId;
        if (isNearBottomRef.current && !isChatCollapsed) {
          scrollChatToBottom("auto");
        }
      }
      return;
    }

    if (newestId && newestId !== prevNewestMsgIdRef.current) {
      prevNewestMsgIdRef.current = newestId;
      if (isChatCollapsed) {
        setIsChatCollapsed(false);
      }
      if (isNearBottomRef.current) {
        scrollChatToBottom("smooth");
      }
    }
  }, [messages, activeChannel, isLoadingMessages, isChatCollapsed, setIsChatCollapsed, scrollChatToBottom]);

  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    if (typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("field-sizing", "content")) {
      return;
    }
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [composerText]);

  const triggerLoadOlder = React.useCallback(() => {
    if (!hasMoreMessages || isLoadingOlderMessages || !onLoadOlderMessages || messages.length === 0) {
      return;
    }
    const container = chatScrollRef.current;
    if (container) {
      prependAnchorRef.current = {
        prevScrollHeight: container.scrollHeight,
        prevScrollTop: container.scrollTop,
        firstId: messages[0]?.id ?? "",
      };
    }
    void onLoadOlderMessages();
  }, [hasMoreMessages, isLoadingOlderMessages, messages, onLoadOlderMessages]);

  const handleChatScroll = () => {
    const container = chatScrollRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    const nearBottom = distanceFromBottom < 120;
    isNearBottomRef.current = nearBottom;
    setShowScrollToBottom(!nearBottom);

    if (container.scrollTop < 64) {
      triggerLoadOlder();
    }
  };

  const scrollToLatest = () => {
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);
    scrollChatToBottom("smooth");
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

  const flushRoadmapSave = React.useCallback(
    async (requestId: string, items: WorkspaceRoadmapItem[]) => {
      if (!onUpdateRoadmap) return;
      if (roadmapSaveInFlightRef.current) {
        queuedRoadmapSaveRef.current = { requestId, items };
        return;
      }
      roadmapSaveInFlightRef.current = true;
      try {
        await onUpdateRoadmap(requestId, items);
        if (activeRequestIdRef.current === requestId && !queuedRoadmapSaveRef.current) {
          setScheduleSavedMsg("Jadwal fitur disimpan.");
        }
      } catch {
        // Error ditangkap & ditampilkan lewat roadmapError banner agar tidak memicu unhandled rejection
        if (activeRequestIdRef.current === requestId) {
          setScheduleSavedMsg(null);
        }
      } finally {
        roadmapSaveInFlightRef.current = false;
        const queued = queuedRoadmapSaveRef.current;
        if (queued && queued.requestId === activeRequestIdRef.current) {
          queuedRoadmapSaveRef.current = null;
          void flushRoadmapSave(queued.requestId, queued.items);
        } else {
          queuedRoadmapSaveRef.current = null;
        }
      }
    },
    [onUpdateRoadmap]
  );

  const handleSaveRoadmapList = async (items: WorkspaceRoadmapItem[]) => {
    if (ganttDebounceTimerRef.current) {
      clearTimeout(ganttDebounceTimerRef.current);
      ganttDebounceTimerRef.current = null;
    }
    setScheduleSavedMsg(null);
    setDismissedDeployPrompt(false);
    setDraftRoadmap(items);
    if (selectedRequest && onUpdateRoadmap) {
      await flushRoadmapSave(selectedRequest.id, items);
    }
  };

  const handleDebouncedGanttSave = (items: WorkspaceRoadmapItem[]) => {
    setDismissedDeployPrompt(false);
    setDraftRoadmap(items);
    if (!selectedRequest || !onUpdateRoadmap) return;

    const targetRequestId = selectedRequest.id;
    setScheduleSavedMsg("Menyimpan perubahan jadwal...");
    if (ganttDebounceTimerRef.current) {
      clearTimeout(ganttDebounceTimerRef.current);
    }
    ganttDebounceTimerRef.current = setTimeout(() => {
      ganttDebounceTimerRef.current = null;
      if (activeRequestIdRef.current === targetRequestId) {
        void flushRoadmapSave(targetRequestId, items);
      }
    }, 450);
  };

  const handleReorderRoadmap = async (fromIdx: number, toIdx: number, persistImmediately: boolean) => {
    if (isStaff || fromIdx === toIdx || toIdx < 0 || toIdx >= draftRoadmap.length) return;
    const next = [...draftRoadmap];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    const normalized = next.map((item, idx) => ({ ...item, priority_order: idx + 1 }));
    setDraftRoadmap(normalized);

    if (persistImmediately && selectedRequest && onUpdateRoadmap) {
      await flushRoadmapSave(selectedRequest.id, normalized);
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
      await flushRoadmapSave(selectedRequest.id, updated);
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

  const otherClientProjects = React.useMemo(
    () =>
      (requests || []).filter(
        (r) => r.id !== selectedRequest?.id && r.status !== "cancelled"
      ),
    [requests, selectedRequest?.id]
  );

  const allProjectsWithDraft = React.useMemo(
    () =>
      selectedRequest
        ? [
            ...otherClientProjects,
            {
              id: selectedRequest.id,
              title: selectedRequest.title,
              status: selectedRequest.status,
              roadmap_items: draftRoadmap,
            },
          ]
        : otherClientProjects,
    [
      draftRoadmap,
      otherClientProjects,
      selectedRequest,
    ]
  );

  const todaySlotSummary = React.useMemo(
    () => computeTodaySlotSummary(allProjectsWithDraft, activeSlotLimit),
    [activeSlotLimit, allProjectsWithDraft]
  );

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

  const canClientReorder =
    !isStaff && selectedRequest.status !== "cancelled";
  const canAddFeature =
    selectedRequest.status !== "cancelled";
  const isInboxProject = selectedRequest.status === "inbox";
  const canClientSubmitChange =
    !isStaff &&
    (selectedRequest.status === "planned" ||
      selectedRequest.status === "active" ||
      selectedRequest.status === "in_review");
  const pendingChanges = changeRequests.filter((cr) => cr.status === "pending");
  const pendingProjectChange = pendingChanges.find((cr) => cr.target_type === "project");
  const pendingChangeByItem = new Map(
    pendingChanges
      .filter((cr) => cr.target_type === "feature" && cr.target_item_id)
      .map((cr) => [cr.target_item_id as string, cr] as const)
  );
  const doneCount = draftRoadmap.filter((item) => item.done).length;
  const isAllFeaturesDone = draftRoadmap.length > 0 && doneCount === draftRoadmap.length;
  const isProjectReadyToDeploy = !isStaff && (selectedRequest.status === "done" || isAllFeaturesDone);
  const hasActiveDeploy = Boolean(
    deployStatus && deployStatus !== "cancelled" && deployStatus !== "rejected"
  );
  const scheduledCount = draftRoadmap.filter(
    (item) => item.done || Boolean(item.start_date && item.end_date)
  ).length;
  const referenceMedia = selectedRequest.reference_media ?? [];
  const targetOrgForAssets = selectedRequest.org_id || selectedOrgId;
  const projectAssetsHref =
    isStaff && targetOrgForAssets
      ? `/assets?org=${encodeURIComponent(targetOrgForAssets)}&request=${encodeURIComponent(selectedRequest.id)}`
      : `/assets?request=${encodeURIComponent(selectedRequest.id)}`;
  const resolvedBackHref =
    backHref ?? (isStaff ? (selectedOrgId ? `/clients/${selectedOrgId}` : "/clients") : "/dashboard");
  const resolvedBackLabel = backLabel ?? (isStaff ? "Detail Klien" : "Dashboard");

  const normalizedFeatureQuery = featureSearch.trim().toLowerCase();
  const indexedDraft = draftRoadmap
    .map((item, rawIdx) => ({ item, rawIdx }))
    .filter(({ item }) =>
      normalizedFeatureQuery
        ? item.title.toLowerCase().includes(normalizedFeatureQuery) ||
          (item.description || "").toLowerCase().includes(normalizedFeatureQuery)
        : true
    );

  const mainEntries = indexedDraft.filter(({ item }) =>
    isStaff
      ? !item.done
      : !item.done || !item.client_read_at || locallyViewingReadIds.has(item.id)
  );

  const archivedEntries = indexedDraft
    .filter(({ item }) =>
      isStaff
        ? item.done
        : item.done && Boolean(item.client_read_at) && !locallyViewingReadIds.has(item.id)
    )
    .sort((a, b) =>
      (b.item.completed_at || "").localeCompare(a.item.completed_at || "")
    );

  const unreadOrViewingDoneIds = !isStaff
    ? mainEntries.filter(({ item }) => item.done).map(({ item }) => item.id)
    : [];

  const handleToggleFeatureExpand = (item: WorkspaceRoadmapItem, itemKey: string) => {
    const nextExpanded = expandedItemKey !== itemKey;
    setExpandedItemKey(nextExpanded ? itemKey : null);
    if (!isStaff && item.done) {
      if (nextExpanded) {
        if (!item.client_read_at) {
          setLocallyViewingReadIds((prev) => {
            const next = new Set(prev);
            next.add(item.id);
            return next;
          });
          void onMarkRoadmapItemsRead?.(selectedRequest.id, [item.id]);
        }
      } else {
        setLocallyViewingReadIds((prev) => {
          if (!prev.has(item.id)) return prev;
          const next = new Set(prev);
          next.delete(item.id);
          return next;
        });
      }
    }
  };

  const handleDismissReadDoneItem = (item: WorkspaceRoadmapItem, itemKey: string) => {
    setLocallyViewingReadIds((prev) => {
      if (!prev.has(item.id)) return prev;
      const next = new Set(prev);
      next.delete(item.id);
      return next;
    });
    if (expandedItemKey === itemKey) {
      setExpandedItemKey(null);
    }
    if (!item.client_read_at) {
      void onMarkRoadmapItemsRead?.(selectedRequest.id, [item.id]);
    }
  };

  const renderFeatureRow = (
    item: WorkspaceRoadmapItem,
    rawIdx: number,
    options?: { isArchivedView?: boolean }
  ) => {
    const isItemInProgress = !item.done && item.status === "in_progress";
    const isItemLocked = item.done || isItemInProgress;
    const canClientItemDrag =
      !options?.isArchivedView && !isStaff && canClientReorder && !isItemLocked;
    const itemKey = item.id || `${item.title}-${rawIdx}`;
    const isExpanded = expandedItemKey === itemKey;
    const hasSchedule = Boolean(item.start_date && item.end_date);
    const isDragging = draggingIdx === rawIdx;
    const isDragTarget = dragOverIdx === rawIdx && draggingIdx !== rawIdx;
    const showClientNewDoneBadge = !options?.isArchivedView && !isStaff && item.done;
    const itemPendingChange = pendingChangeByItem.get(item.id);

    return (
      <li
        key={itemKey}
        draggable={canClientItemDrag && !isExpanded}
        onDragStart={() => {
          if (canClientItemDrag) setDraggingIdx(rawIdx);
        }}
        onDragOver={(e) => {
          if (!canClientItemDrag) return;
          e.preventDefault();
          if (dragOverIdx !== rawIdx) setDragOverIdx(rawIdx);
        }}
        onDragLeave={() => {
          if (dragOverIdx === rawIdx) setDragOverIdx(null);
        }}
        onDrop={(e) => {
          e.preventDefault();
          if (draggingIdx !== null) {
            void handleReorderRoadmap(draggingIdx, rawIdx, true);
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
            : showClientNewDoneBadge
            ? "border-success/40 bg-success-subtle/30"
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
                    void handleReorderRoadmap(rawIdx, rawIdx - 1, true);
                  } else if (e.key === "ArrowDown") {
                    e.preventDefault();
                    void handleReorderRoadmap(rawIdx, rawIdx + 1, true);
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
                onChange={() => void handleToggleRoadmapDone(rawIdx)}
                className="cursor-pointer"
              />
            )}
            <button
              type="button"
              aria-expanded={isExpanded}
              onClick={() => handleToggleFeatureExpand(item, itemKey)}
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
                  item.done && options?.isArchivedView
                    ? "line-through text-muted-foreground"
                    : "text-foreground"
                )}
              >
                {rawIdx + 1}. {item.title}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isItemInProgress && (
              <span className="px-2 py-0.5 rounded-full bg-info-subtle text-info font-semibold">
                Dikerjakan
              </span>
            )}

            {showClientNewDoneBadge && (
              <>
                <span className="px-2 py-0.5 rounded-full bg-success-subtle text-success font-semibold">
                  Baru Selesai
                </span>
                {onMarkRoadmapItemsRead && (
                  <button
                    type="button"
                    onClick={() => handleDismissReadDoneItem(item, itemKey)}
                    className="px-2 py-0.5 rounded-md border border-border bg-surface text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                  >
                    Tandai Dibaca
                  </button>
                )}
              </>
            )}

            {isStaff && !item.done && onToggleFeatureInProgress && (
              <button
                type="button"
                disabled={isMutatingChange}
                onClick={() =>
                  void onToggleFeatureInProgress(
                    selectedRequest.id,
                    item.id,
                    isItemInProgress ? "queued" : "in_progress"
                  )
                }
                aria-label={
                  isItemInProgress
                    ? `Jeda pengerjaan ${item.title}`
                    : `Tandai sedang dikerjakan ${item.title}`
                }
                title={isItemInProgress ? "Jeda pengerjaan" : "Tandai sedang dikerjakan"}
                className={cn(
                  "h-7 w-7 rounded-lg border border-border flex items-center justify-center transition-colors cursor-pointer",
                  isItemInProgress
                    ? "bg-info-subtle text-info border-info/40"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                )}
              >
                {isItemInProgress ? (
                  <Pause className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Play className="h-3 w-3" aria-hidden="true" />
                )}
              </button>
            )}

            {!isStaff && !item.done && (
              <>
                {isInboxProject ? (
                  <>
                    {onEditFeature && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingFeature(item);
                          setEditFeatTitle(item.title);
                          setEditFeatKind((item.kind as WorkspaceRoadmapKind) || "feature");
                          setEditFeatDesc(item.description || "");
                          setEditFeatErr(null);
                        }}
                        aria-label={`Edit fitur ${item.title}`}
                        title="Edit fitur"
                        className="h-7 w-7 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-secondary flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                    {onDeleteFeature && (
                      <button
                        type="button"
                        disabled={isMutatingChange}
                        onClick={() => void onDeleteFeature(selectedRequest.id, item.id)}
                        aria-label={`Hapus fitur ${item.title}`}
                        title="Hapus fitur"
                        className="h-7 w-7 rounded-lg border border-border text-muted-foreground hover:text-destructive hover:bg-danger-subtle flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </>
                ) : canClientSubmitChange ? (
                  itemPendingChange ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning-subtle text-warning font-medium">
                      <span>Menunggu Tinjauan</span>
                      {onWithdrawChangeRequest && (
                        <button
                          type="button"
                          onClick={() =>
                            void onWithdrawChangeRequest(selectedRequest.id, itemPendingChange.id)
                          }
                          aria-label={`Tarik usulan ${item.title}`}
                          title="Tarik usulan"
                          className="hover:text-destructive cursor-pointer"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      )}
                    </span>
                  ) : (
                    onSubmitChangeRequest &&
                    !isItemInProgress && (
                      <button
                        type="button"
                        onClick={() => {
                          setChangeModalTarget({ type: "feature", item });
                          setCrAction("edit");
                          setCrTitle(item.title);
                          setCrDesc(item.description || "");
                          setCrKind((item.kind as WorkspaceRoadmapKind) || "feature");
                          setCrReason("");
                          setCrErr(null);
                        }}
                        aria-label={`Ajukan ubah fitur ${item.title}`}
                        title="Ajukan perubahan"
                        className="h-7 w-7 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-secondary flex items-center justify-center cursor-pointer"
                      >
                        <FilePenLine className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )
                  )
                ) : null}
              </>
            )}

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
                    href={projectAssetsHref}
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
                    <label className="block text-xs text-text-muted">Mulai Fitur</label>
                    <Input
                      type="date"
                      value={item.start_date || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftRoadmap((prev) =>
                          prev.map((m, i) => (i === rawIdx ? { ...m, start_date: val } : m))
                        );
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs text-text-muted">Selesai Fitur</label>
                    <Input
                      type="date"
                      value={item.end_date || ""}
                      min={item.start_date || undefined}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftRoadmap((prev) =>
                          prev.map((m, i) => (i === rawIdx ? { ...m, end_date: val } : m))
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
  };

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
              {selectedRequest.origin === "consultation" && (
                selectedRequest.consultation_id ? (
                  <Link
                    href={`/consultations/${selectedRequest.consultation_id}`}
                    className="px-2 py-0.5 rounded-full bg-info-subtle text-info text-xs font-medium hover:underline shrink-0 cursor-pointer"
                  >
                    Hasil Konsultasi
                  </Link>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-info-subtle text-info text-xs font-medium shrink-0">
                    Hasil Konsultasi
                  </span>
                )
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href={projectAssetsHref}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-secondary text-xs font-medium text-foreground transition-colors min-h-[44px] sm:min-h-9 shrink-0 cursor-pointer"
            >
              <FolderOpen className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              <span>Asset</span>
              {referenceMedia.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-secondary text-muted-foreground text-xs tabular-nums leading-none">
                  {referenceMedia.length}
                </span>
              )}
            </Link>
            {!isStaff && isInboxProject && onEditProject && (
              <button
                type="button"
                onClick={() => {
                  setEditProjectTitle(selectedRequest.title);
                  setEditProjectDesc(selectedRequest.description);
                  setEditProjectErr(null);
                  setIsEditProjectOpen(true);
                }}
                aria-label="Edit project"
                title="Edit project"
                className="inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            {!isStaff && isInboxProject && onCancelProject && (
              <button
                type="button"
                onClick={() => setIsCancelProjectOpen(true)}
                aria-label="Batalkan project"
                title="Batalkan project"
                className="inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive hover:bg-danger-subtle cursor-pointer"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            {!isStaff && canClientSubmitChange && onSubmitChangeRequest && (
              pendingProjectChange ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning-subtle text-warning text-xs font-medium">
                  <span>Menunggu Tinjauan</span>
                  {onWithdrawChangeRequest && (
                    <button
                      type="button"
                      onClick={() =>
                        void onWithdrawChangeRequest(selectedRequest.id, pendingProjectChange.id)
                      }
                      aria-label="Tarik usulan project"
                      title="Tarik usulan"
                      className="hover:text-destructive cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </span>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setChangeModalTarget({ type: "project" });
                    setCrAction("edit");
                    setCrTitle(selectedRequest.title);
                    setCrDesc(selectedRequest.description);
                    setCrReason("");
                    setCrErr(null);
                  }}
                  className="min-h-[44px] sm:min-h-9 shrink-0"
                >
                  Ajukan Ubah
                </Button>
              )
            )}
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

            {isProjectReadyToDeploy && (onRequestDeploy || onOpenApps) && (
              hasActiveDeploy ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenApps?.()}
                  className="min-h-11 sm:min-h-9 shrink-0"
                >
                  <Rocket className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  <span>Status Deploy</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => onRequestDeploy?.()}
                  className="min-h-11 sm:min-h-9 shrink-0"
                >
                  <Rocket className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  <span>Deploy Aplikasi</span>
                </Button>
              )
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
            const showNewDoneDot =
              tab.id === "roadmap" && !isStaff && unreadOrViewingDoneIds.length > 0;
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
                {showNewDoneDot && (
                  <span className="h-2 w-2 rounded-full bg-success shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Split Workspace: Daftar Fitur (Primary) + Collapsible Chat Rail */}
        <div
          data-testid="workspace-split-grid"
          data-chat-collapsed={isChatCollapsed ? "true" : "false"}
          className="workspace-split-grid flex-1 min-h-0"
        >
          {/* LEFT PANE (PRIMARY): Pure Markdown Brief, Reference Media, Milestones & Gantt */}
          <section
            aria-label="Request dan Milestone Project"
            className={cn(
              "workspace-features-pane threads-container p-5 flex flex-col min-h-0 overflow-y-auto space-y-5",
              mobilePane === "chat" && "hidden lg:flex"
            )}
          >
            {/* Project Brief (.md collapsible), Visual Brief Metadata & Reference Media */}
            <div className="space-y-3">
              <ProjectBriefMeta
                priority={selectedRequest.priority}
                uiStyle={selectedRequest.ui_style}
                uiStyleNote={selectedRequest.ui_style_note}
                colorTheme={selectedRequest.color_theme}
                secondaryColor={selectedRequest.secondary_color}
                accentColor={selectedRequest.accent_color}
              />

              {selectedRequest.description && (
                <MarkdownCollapsible
                  content={selectedRequest.description}
                  maxChars={240}
                  maxLines={5}
                />
              )}

              {selectedRequest.consultation_id ? (
                <Link
                  href={`/consultations/${selectedRequest.consultation_id}`}
                  className="rounded-xl border border-border/60 bg-surface-raised hover:bg-secondary/60 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                >
                  <span className="font-medium text-foreground">Masalah Awal Klien</span>
                  <span className="text-link font-medium inline-flex items-center gap-1 shrink-0">
                    <span>Lihat Hasil Konsultasi →</span>
                  </span>
                </Link>
              ) : (
                selectedRequest.original_problem_text && (
                  <details className="rounded-xl border border-border/60 bg-surface-raised px-3.5 py-2.5 text-xs">
                    <summary className="font-medium text-muted-foreground hover:text-foreground cursor-pointer">
                      Masalah Awal Klien
                    </summary>
                    <p className="mt-2 text-muted-foreground whitespace-pre-wrap leading-relaxed">
                      {selectedRequest.original_problem_text}
                    </p>
                  </details>
                )
              )}

              {isStaff && pendingChanges.length > 0 && onReviewChangeRequest && (
                <div className="rounded-xl border border-warning/40 bg-warning-subtle/40 p-3 space-y-2 text-xs">
                  <div className="font-semibold text-foreground">
                    Usulan Perubahan Klien ({pendingChanges.length})
                  </div>
                  <ul className="space-y-1.5">
                    {pendingChanges.map((cr) => (
                      <li
                        key={cr.id}
                        className="rounded-lg border border-border/60 bg-surface p-2.5 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5 flex-1">
                          <div className="font-medium text-foreground truncate">
                            {cr.action === "edit" ? "Edit" : cr.action === "remove" ? "Hapus" : "Batal"}:{" "}
                            {cr.target_title_snapshot}
                            {cr.proposed_title && cr.action === "edit" ? ` → ${cr.proposed_title}` : ""}
                          </div>
                          <div className="text-muted-foreground truncate">Alasan: {cr.reason}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isMutatingChange}
                            onClick={() => void onReviewChangeRequest(cr.id, "rejected", "")}
                            className="min-h-8"
                          >
                            Tolak
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={isMutatingChange}
                            onClick={() => void onReviewChangeRequest(cr.id, "approved", "")}
                            className="min-h-8"
                          >
                            Terima
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {referenceMedia.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Lampiran &amp; Asset Referensi ({referenceMedia.length})
                    </span>
                    <Link
                      href={projectAssetsHref}
                      className="text-xs font-medium text-link hover:underline cursor-pointer"
                    >
                      Buka di Asset →
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {referenceMedia.map((media, idx) => {
                      const externalUrl = media.external_url?.trim();
                      const isGoogleDriveLink = Boolean(
                        externalUrl &&
                          /^https:\/\/(drive|docs)\.google\.com\//i.test(externalUrl)
                      );
                      if (isGoogleDriveLink && externalUrl) {
                        return (
                          <div
                            key={`${externalUrl}-${idx}`}
                            className="rounded-xl border border-border bg-surface-sunken p-2.5 flex flex-col justify-between gap-2"
                          >
                            <div className="flex items-start gap-2 min-w-0">
                              <span className="h-8 w-8 rounded-lg border border-border bg-card flex items-center justify-center shrink-0 text-primary">
                                <Link2 className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-medium text-foreground truncate">
                                  {media.original_name || "Tautan Google Drive"}
                                </div>
                                <div className="text-xs text-muted-foreground truncate">
                                  {externalUrl}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center justify-end pt-1 border-t border-border/50 text-xs">
                              <a
                                href={externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border bg-card hover:bg-secondary text-foreground cursor-pointer"
                              >
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                <span>Buka Drive</span>
                              </a>
                            </div>
                          </div>
                        );
                      }

                      const url = getAssetContentUrl(media.asset_id);
                      const downloadUrl = `${url}?download=1`;
                      const isImage =
                        media.mime_type?.startsWith("image/") ||
                        /\.(png|jpe?g|webp)$/i.test(media.original_name);
                      const isDeleted = media.status === "deleted";
                      const isExpiredByDate =
                        Boolean(media.expires_at) && Date.parse(media.expires_at) <= Date.now();
                      const isExpired =
                        !media.asset_id ||
                        isDeleted ||
                        media.status === "expired" ||
                        Boolean(failedRefMediaIds[media.asset_id]) ||
                        isExpiredByDate;

                      if (isExpired) {
                        return (
                          <div
                            key={`${media.asset_id || media.original_name}-${idx}`}
                            className="rounded-xl border border-dashed border-border bg-surface-sunken/70 p-2.5 flex flex-col justify-between gap-2 text-muted-foreground"
                          >
                            <div className="flex items-start gap-2 min-w-0">
                              <span className="h-8 w-8 rounded-lg border border-dashed border-border bg-card flex items-center justify-center shrink-0 text-muted-foreground">
                                <ImageOff className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-medium text-foreground truncate">
                                  {media.original_name}
                                </div>
                                <div className="text-xs text-muted-foreground truncate">
                                  {media.group_label || "Lampiran"}
                                </div>
                              </div>
                            </div>
                            <div className="pt-1 border-t border-border/50 text-xs text-muted-foreground truncate tabular-nums">
                              {isDeleted
                                ? "Berkas sudah dihapus"
                                : media.purged_at
                                  ? `Dihapus · ${formatDateID(media.purged_at)}`
                                  : isExpiredByDate && media.expires_at
                                    ? `Dihapus otomatis · ${formatDateID(media.expires_at)}`
                                    : media.status === "expired" && media.expires_at
                                      ? `Dihapus otomatis · ${formatDateID(media.expires_at)}`
                                      : "Berkas tidak tersedia"}
                            </div>
                          </div>
                        );
                      }

                      if (!isImage) {
                        return (
                          <div
                            key={`${media.asset_id}-${idx}`}
                            className="rounded-xl border border-border bg-surface-sunken p-2.5 flex flex-col justify-between gap-2"
                          >
                            <div className="flex items-start gap-2 min-w-0">
                              <span className="h-8 w-8 rounded-lg border border-border bg-card flex items-center justify-center shrink-0 text-muted-foreground">
                                <FileText className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-medium text-foreground truncate">
                                  {media.original_name}
                                </div>
                                <div className="text-xs text-muted-foreground truncate">
                                  {[
                                    media.group_label,
                                    media.size_bytes > 0 ? formatBytes(media.size_bytes) : "",
                                  ]
                                    .filter(Boolean)
                                    .join(" · ") || "Dokumen"}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-border/50 text-xs">
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border bg-card hover:bg-secondary text-foreground cursor-pointer"
                              >
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                <span>Pratinjau</span>
                              </a>
                              <a
                                href={downloadUrl}
                                download={media.original_name}
                                aria-label={`Unduh ${media.original_name}`}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border bg-card hover:bg-secondary text-foreground cursor-pointer"
                              >
                                <Download className="h-3 w-3" aria-hidden="true" />
                                <span>Unduh</span>
                              </a>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={`${media.asset_id}-${idx}`}
                          className="rounded-xl border border-border bg-surface-sunken overflow-hidden flex flex-col"
                        >
                          <button
                            type="button"
                            onClick={() => setLightboxImage({ url, name: media.original_name })}
                            className="text-left group cursor-pointer w-full"
                          >
                            <ProgressiveImage
                              src={url}
                              alt={media.original_name}
                              loading="lazy"
                              decoding="async"
                              onError={() =>
                                setFailedRefMediaIds((prev) => ({
                                  ...prev,
                                  [media.asset_id]: true,
                                }))
                              }
                              wrapperClassName="h-20 w-full"
                              className="h-20 w-full object-cover group-hover:opacity-90 transition-opacity"
                            />
                          </button>
                          <div className="px-2 py-1.5 border-t border-border/50 flex items-center justify-between gap-1.5 text-xs">
                            <div className="min-w-0 flex-1">
                              <div className="text-foreground truncate">{media.original_name}</div>
                              {media.group_label && (
                                <div className="text-muted-foreground truncate">
                                  {media.group_label}
                                </div>
                              )}
                            </div>
                            <a
                              href={downloadUrl}
                              download={media.original_name}
                              aria-label={`Unduh ${media.original_name}`}
                              className="inline-flex items-center justify-center h-7 w-7 rounded-md border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                            >
                              <Download className="h-3 w-3" aria-hidden="true" />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {isStaff ? (
                <div className="p-3 rounded-xl border border-border bg-surface-raised flex flex-wrap items-center justify-between gap-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground tabular-nums">
                      {scheduledCount}/{draftRoadmap.length} fitur terjadwal
                      {selectedRequest.estimated_duration ? ` · ${selectedRequest.estimated_duration}` : ""}
                    </span>
                    {activeSlotLimit > 0 && (
                      <SlotUsageBadge summary={todaySlotSummary} planName={planName} compact />
                    )}
                  </div>

                  {onTransitionStatus && selectedRequest.status === "inbox" && (
                    <div className="flex items-center gap-2 shrink-0">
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
                    </div>
                  )}
                </div>
              ) : isProjectReadyToDeploy && (onRequestDeploy || onOpenApps) && !dismissedDeployPrompt ? (
                <div className="p-3 rounded-xl border border-success/30 bg-success-subtle text-xs flex flex-wrap items-center justify-between gap-2.5">
                  <div className="font-medium text-foreground min-w-0 flex-1">
                    {hasActiveDeploy
                      ? "Pengajuan deploy untuk project ini sedang diproses."
                      : isAllFeaturesDone
                      ? "Semua fitur selesai. Ingin deploy aplikasi ini?"
                      : "Project selesai. Ingin deploy aplikasi ini?"}
                  </div>
                  {hasActiveDeploy ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => onOpenApps?.()}
                      className="min-h-11 sm:min-h-8 shrink-0"
                    >
                      <span>Lihat Status</span>
                    </Button>
                  ) : (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setDismissedDeployPrompt(true)}
                        className="min-h-11 sm:min-h-8"
                      >
                        Belum
                      </Button>
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => onRequestDeploy?.()}
                        className="min-h-11 sm:min-h-8"
                      >
                        <Rocket className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                        <span>Ya, Deploy</span>
                      </Button>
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-foreground">
                      {selectedRequest.confirmed_at || selectedRequest.status !== "inbox"
                        ? `Disetujui Tim Developer${selectedRequest.estimated_duration ? `: ${selectedRequest.estimated_duration}` : ""}`
                        : "Menunggu konfirmasi tim developer"}
                    </div>
                    {activeSlotLimit > 0 && (
                      <SlotUsageBadge summary={todaySlotSummary} planName={planName} compact />
                    )}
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
                <div className="flex items-center gap-2 flex-wrap">
                  {!isStaff && unreadOrViewingDoneIds.length > 0 && onMarkRoadmapItemsRead && (
                    <button
                      type="button"
                      onClick={() => {
                        setLocallyViewingReadIds((prev) => {
                          const next = new Set(prev);
                          unreadOrViewingDoneIds.forEach((id) => next.delete(id));
                          return next;
                        });
                        setExpandedItemKey(null);
                        void onMarkRoadmapItemsRead(selectedRequest.id, unreadOrViewingDoneIds);
                      }}
                      className="px-2 py-1 rounded-md border border-border bg-surface-raised text-xs text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                    >
                      Sembunyikan Selesai ({unreadOrViewingDoneIds.length})
                    </button>
                  )}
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
                        Timeline
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {draftRoadmap.length > 8 && roadmapViewMode === "list" && (
                <div>
                  <Input
                    variant="search"
                    aria-label="Cari fitur di project ini"
                    placeholder="Cari nama fitur..."
                    value={featureSearch}
                    onChange={(e) => {
                      setFeatureSearch(e.target.value);
                      setActiveVisibleLimit(20);
                      setArchiveVisibleLimit(15);
                    }}
                  />
                </div>
              )}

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
                  slotLimit={activeSlotLimit}
                  planName={planName}
                  currentProjectId={selectedRequest.id}
                  currentProjectTitle={selectedRequest.title}
                  otherProjects={otherClientProjects}
                  onUpdateItems={(nextItems) => handleDebouncedGanttSave(nextItems)}
                />
              ) : draftRoadmap.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-border text-xs text-muted-foreground text-center">
                  Belum ada fitur di project ini.
                </div>
              ) : (
                <div className="space-y-3">
                  {mainEntries.length === 0 && archivedEntries.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-border text-xs text-muted-foreground text-center">
                      Tidak ada fitur yang cocok dengan pencarian.
                    </div>
                  ) : mainEntries.length === 0 ? (
                    <div className="p-3.5 rounded-xl border border-dashed border-border text-xs text-muted-foreground text-center">
                      Semua fitur saat ini sudah selesai. Klik &quot;+ Tambah Fitur&quot; di atas untuk menambahkan fitur berikutnya.
                    </div>
                  ) : (
                    <>
                      <ol className="space-y-1.5">
                        {mainEntries
                          .slice(0, activeVisibleLimit)
                          .map(({ item, rawIdx }) => renderFeatureRow(item, rawIdx))}
                      </ol>
                      {mainEntries.length > activeVisibleLimit && (
                        <div className="flex justify-center pt-1">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setActiveVisibleLimit((prev) => prev + 20)}
                          >
                            Tampilkan fitur lainnya ({mainEntries.length - activeVisibleLimit})
                          </Button>
                        </div>
                      )}
                    </>
                  )}

                  {archivedEntries.length > 0 && (
                    <details className="pt-1 group">
                      <summary className="cursor-pointer list-none flex items-center justify-between rounded-lg px-2.5 py-2 bg-surface-raised border border-border/50 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
                        <span>Riwayat Fitur Selesai ({archivedEntries.length})</span>
                        <ChevronDown
                          className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
                          aria-hidden="true"
                        />
                      </summary>
                      <div className="pt-2 space-y-2">
                        <ol className="space-y-1.5">
                          {archivedEntries
                            .slice(0, archiveVisibleLimit)
                            .map(({ item, rawIdx }) =>
                              renderFeatureRow(item, rawIdx, { isArchivedView: true })
                            )}
                        </ol>
                        {archivedEntries.length > archiveVisibleLimit && (
                          <div className="flex justify-center">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setArchiveVisibleLimit((prev) => prev + 15)}
                            >
                              Muat 15 fitur selesai sebelumnya
                            </Button>
                          </div>
                        )}
                      </div>
                    </details>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* RIGHT PANE (COLLAPSIBLE RAIL): ChatGPT-Style Conversation Stream */}
          <div
            className={cn(
              "workspace-chat-shell threads-container overflow-clip bg-background relative flex flex-col min-h-0",
              mobilePane !== "chat" && "hidden lg:flex"
            )}
          >
            <button
              type="button"
              onClick={() => setIsChatCollapsed(false)}
              aria-label="Buka Chat"
              title="Buka panel diskusi"
              aria-expanded={!isChatCollapsed}
              aria-controls="ws-chat-panel"
              className="workspace-chat-rail h-full w-full flex-col items-center justify-between py-4 px-1.5 hover:bg-muted/40 transition-colors cursor-pointer"
            >
              <PanelRightOpen className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
              <div className="flex flex-col items-center gap-2">
                <MessageSquare className="h-4 w-4 text-foreground shrink-0" aria-hidden="true" />
                <span className="workspace-rail-label text-xs font-medium text-muted-foreground">
                  Diskusi
                </span>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                {messages.length}
              </span>
            </button>

            <section
              id="ws-chat-panel"
              aria-label={isStaff ? "Diskusi dengan Klien" : "Diskusi dengan Developer"}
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
              className="workspace-chat-inner flex flex-col min-h-0 overflow-hidden bg-background relative"
            >
              {/* Thread Header */}
              <header className="px-4 py-3 border-b border-border/50 flex items-center justify-between gap-2 shrink-0 bg-surface">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-semibold text-foreground truncate">
                    {isStaff ? "Diskusi dengan Klien" : "Diskusi dengan Developer"}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsChatCollapsed(true)}
                    aria-label="Tutup Chat"
                    title="Perkecil panel diskusi"
                    aria-expanded={!isChatCollapsed}
                    aria-controls="ws-chat-panel"
                    className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
                  >
                    <PanelRightClose className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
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
                        {isStaff ? "Mulai diskusi dengan klien" : "Mulai diskusi dengan developer"}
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
                  <>
                    {isLoadingOlderMessages ? (
                      <div className="flex items-center justify-center gap-1.5 py-2 text-xs text-muted-foreground">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        <span>Memuat pesan terdahulu...</span>
                      </div>
                    ) : hasMoreMessages && onLoadOlderMessages ? (
                      <div className="flex justify-center py-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={triggerLoadOlder}
                        >
                          Muat pesan terdahulu
                        </Button>
                      </div>
                    ) : (
                      <div className="flex justify-center py-1">
                        <span className="px-3 py-1 rounded-full bg-surface-raised border border-border/50 text-xs text-muted-foreground text-center">
                          Riwayat percakapan disimpan maksimal 90 hari atau 500 pesan terbaru per project (media gambar dihapus otomatis dalam 30 hari).
                        </span>
                      </div>
                    )}

                    {messages.map((msg, idx) => {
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
                  })}
                  </>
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
                                <ProgressiveImage
                                  src={attUrl}
                                  alt={att.original_name}
                                  width={56}
                                  height={56}
                                  decoding="async"
                                  wrapperClassName="h-14 w-14"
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
                    placeholder={
                      isStaff
                        ? "Tulis pesan atau tempel gambar untuk klien..."
                        : "Tulis pesan atau tempel gambar untuk developer..."
                    }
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
              <ProgressiveImage
                src={lightboxImage.url}
                alt={lightboxImage.name}
                decoding="async"
                wrapperClassName="inline-flex items-center justify-center max-h-96 max-w-full"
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

      {/* Client Direct Edit Project (Inbox Only) */}
      {!isStaff && onEditProject && (
        <Modal
          isOpen={isEditProjectOpen}
          onClose={() => setIsEditProjectOpen(false)}
          preventCloseWhenDirty={
            editProjectTitle !== selectedRequest.title ||
            editProjectDesc !== selectedRequest.description
          }
          title="Edit Project"
          description="Perubahan langsung berlaku selama project masih di inbox."
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (editProjectTitle.trim().length < 3) {
                setEditProjectErr("Judul project minimal 3 karakter.");
                return;
              }
              if (editProjectDesc.trim().length < 10) {
                setEditProjectErr("Deskripsi minimal 10 karakter.");
                return;
              }
              setEditProjectErr(null);
              await onEditProject(selectedRequest.id, {
                title: editProjectTitle.trim(),
                description: editProjectDesc.trim(),
                expected_version: selectedRequest.version,
              });
              setIsEditProjectOpen(false);
            }}
            className="space-y-3 text-xs"
          >
            {(editProjectErr || changeError) && (
              <p role="alert" className="text-destructive">
                {editProjectErr || changeError}
              </p>
            )}
            <div className="space-y-1">
              <label htmlFor="ws-edit-proj-title" className="block font-medium text-foreground">
                Judul Project
              </label>
              <Input
                id="ws-edit-proj-title"
                autoFocus
                value={editProjectTitle}
                onChange={(e) => setEditProjectTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="ws-edit-proj-desc" className="block font-medium text-foreground">
                Deskripsi
              </label>
              <textarea
                id="ws-edit-proj-desc"
                rows={4}
                value={editProjectDesc}
                onChange={(e) => setEditProjectDesc(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground resize-y"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsEditProjectOpen(false)}>
                Batal
              </Button>
              <Button type="submit" size="sm" isLoading={isMutatingChange}>
                Simpan
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Client Direct Cancel Project Confirmation (Inbox Only) */}
      {!isStaff && onCancelProject && (
        <Modal
          isOpen={isCancelProjectOpen}
          onClose={() => setIsCancelProjectOpen(false)}
          title="Batalkan Project?"
          description="Project yang dibatalkan di inbox akan diarsipkan dan tidak memotong kuota paket."
        >
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              autoFocus
              onClick={() => setIsCancelProjectOpen(false)}
            >
              Kembali
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              isLoading={isTransitioning}
              onClick={async () => {
                await onCancelProject(selectedRequest.id);
                setIsCancelProjectOpen(false);
              }}
            >
              Batalkan
            </Button>
          </div>
        </Modal>
      )}

      {/* Client Direct Edit Feature (Inbox Only) */}
      {!isStaff && editingFeature && onEditFeature && (
        <Modal
          isOpen={Boolean(editingFeature)}
          onClose={() => setEditingFeature(null)}
          preventCloseWhenDirty={
            editFeatTitle !== editingFeature.title ||
            editFeatDesc !== (editingFeature.description || "")
          }
          title="Edit Fitur"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (editFeatTitle.trim().length < 2) {
                setEditFeatErr("Nama fitur minimal 2 karakter.");
                return;
              }
              setEditFeatErr(null);
              await onEditFeature(selectedRequest.id, editingFeature.id, {
                title: editFeatTitle.trim(),
                description: editFeatDesc.trim(),
                kind: editFeatKind,
                expected_version: selectedRequest.version,
              });
              setEditingFeature(null);
            }}
            className="space-y-3 text-xs"
          >
            {editFeatErr && <p role="alert" className="text-destructive">{editFeatErr}</p>}
            <div className="space-y-1">
              <label htmlFor="ws-edit-feat-title" className="block font-medium text-foreground">
                Nama Fitur
              </label>
              <Input
                id="ws-edit-feat-title"
                autoFocus
                value={editFeatTitle}
                onChange={(e) => setEditFeatTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="ws-edit-feat-kind" className="block font-medium text-foreground">
                Kategori
              </label>
              <select
                id="ws-edit-feat-kind"
                value={editFeatKind}
                onChange={(e) => setEditFeatKind(e.target.value as WorkspaceRoadmapKind)}
                className="native-select w-full h-9 text-xs"
              >
                {KIND_OPTIONS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="ws-edit-feat-desc" className="block font-medium text-foreground">
                Deskripsi
              </label>
              <textarea
                id="ws-edit-feat-desc"
                rows={3}
                value={editFeatDesc}
                onChange={(e) => setEditFeatDesc(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground resize-y"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditingFeature(null)}>
                Batal
              </Button>
              <Button type="submit" size="sm" isLoading={isMutatingChange}>
                Simpan
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Client Mandatory Change Request Modal (Planned / Active / In Review) */}
      {!isStaff && changeModalTarget && onSubmitChangeRequest && (
        <Modal
          isOpen={Boolean(changeModalTarget)}
          onClose={() => setChangeModalTarget(null)}
          preventCloseWhenDirty={crReason.trim().length > 0}
          title={
            changeModalTarget.type === "project"
              ? "Ajukan Perubahan Project"
              : `Ajukan Perubahan: ${changeModalTarget.item.title}`
          }
          description="Karena sudah dijadwalkan/dikerjakan, perubahan perlu ditinjau tim engineer."
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (crReason.trim().length < 5) {
                setCrErr("Tuliskan alasan perubahan minimal 5 karakter.");
                return;
              }
              if (crAction === "edit") {
                if (changeModalTarget.type === "project" && crTitle.trim().length < 3) {
                  setCrErr("Judul usulan minimal 3 karakter.");
                  return;
                }
                if (changeModalTarget.type === "feature" && crTitle.trim().length < 2) {
                  setCrErr("Nama fitur usulan minimal 2 karakter.");
                  return;
                }
              }
              setCrErr(null);
              await onSubmitChangeRequest(selectedRequest.id, {
                target_type: changeModalTarget.type,
                target_item_id:
                  changeModalTarget.type === "feature" ? changeModalTarget.item.id : undefined,
                action: crAction,
                proposed_title: crAction === "edit" ? crTitle.trim() : undefined,
                proposed_description: crAction === "edit" ? crDesc.trim() : undefined,
                proposed_kind:
                  changeModalTarget.type === "feature" && crAction === "edit" ? crKind : undefined,
                reason: crReason.trim(),
              });
              setChangeModalTarget(null);
            }}
            className="space-y-3 text-xs"
          >
            {(crErr || changeError) && (
              <p role="alert" className="text-destructive">
                {crErr || changeError}
              </p>
            )}

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface cursor-pointer">
                <input
                  type="radio"
                  name="cr_action"
                  checked={crAction === "edit"}
                  onChange={() => setCrAction("edit")}
                  className="accent-primary"
                />
                <span>Ubah Isi</span>
              </label>
              <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface cursor-pointer">
                <input
                  type="radio"
                  name="cr_action"
                  checked={crAction === (changeModalTarget.type === "project" ? "cancel" : "remove")}
                  onChange={() =>
                    setCrAction(changeModalTarget.type === "project" ? "cancel" : "remove")
                  }
                  className="accent-primary"
                />
                <span>
                  {changeModalTarget.type === "project" ? "Batalkan Project" : "Hapus Fitur"}
                </span>
              </label>
            </div>

            {crAction === "edit" && (
              <>
                <div className="space-y-1">
                  <label htmlFor="ws-cr-title" className="block font-medium text-foreground">
                    Usulan Judul
                  </label>
                  <Input
                    id="ws-cr-title"
                    value={crTitle}
                    onChange={(e) => setCrTitle(e.target.value)}
                  />
                </div>
                {changeModalTarget.type === "feature" && (
                  <div className="space-y-1">
                    <label htmlFor="ws-cr-kind" className="block font-medium text-foreground">
                      Usulan Kategori
                    </label>
                    <select
                      id="ws-cr-kind"
                      value={crKind}
                      onChange={(e) => setCrKind(e.target.value as WorkspaceRoadmapKind)}
                      className="native-select w-full h-9 text-xs"
                    >
                      {KIND_OPTIONS.map((k) => (
                        <option key={k.value} value={k.value}>
                          {k.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="space-y-1">
                  <label htmlFor="ws-cr-desc" className="block font-medium text-foreground">
                    Usulan Deskripsi
                  </label>
                  <textarea
                    id="ws-cr-desc"
                    rows={3}
                    value={crDesc}
                    onChange={(e) => setCrDesc(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground resize-y"
                  />
                </div>
              </>
            )}

            <div className="space-y-1">
              <label htmlFor="ws-cr-reason" className="block font-medium text-foreground">
                Alasan Perubahan <span aria-hidden="true">*</span>
              </label>
              <textarea
                id="ws-cr-reason"
                rows={2}
                required
                value={crReason}
                onChange={(e) => setCrReason(e.target.value)}
                placeholder="Mengapa perubahan ini diperlukan..."
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground resize-y"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setChangeModalTarget(null)}>
                Batal
              </Button>
              <Button type="submit" size="sm" isLoading={isMutatingChange}>
                Kirim Usulan
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

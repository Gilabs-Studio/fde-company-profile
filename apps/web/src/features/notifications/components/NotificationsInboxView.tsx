import * as React from "react";
import {
  ArrowUpRight,
  Bell,
  Check,
  CheckCheck,
  CreditCard,
  FolderArchive,
  FolderKanban,
  MessageSquare,
  MessageSquareText,
  Package,
  RotateCcw,
  Search,
  Server,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationBar } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import { formatDateTimeID } from "@/shared/lib/format";
import type {
  InAppNotification,
  NotificationCategory,
  NotificationOrgOption,
} from "../types/notification.types";

export interface NotificationsInboxViewProps {
  notifications: InAppNotification[];
  total: number;
  unreadCount: number;
  byCategory?: Record<string, number>;
  page: number;
  perPage: number;
  isStaff: boolean;
  isAdmin?: boolean;
  orgs?: NotificationOrgOption[];
  statusFilter: "unread" | "all";
  categoryFilter: NotificationCategory | "all";
  orgFilter: string;
  searchQuery: string;
  isLoading: boolean;
  isError: boolean;
  markingId?: string | null;
  isMarkingAll?: boolean;
  announcement?: string;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onStatusFilterChange: (status: "unread" | "all") => void;
  onCategoryFilterChange: (category: NotificationCategory | "all") => void;
  onOrgFilterChange: (orgId: string) => void;
  onSearchQueryChange: (q: string) => void;
  onPageChange: (page: number) => void;
  onResetFilters: () => void;
  onRetry: () => void;
  onOpenNotification: (item: InAppNotification) => Promise<unknown> | void;
  onMarkRead: (item: InAppNotification) => Promise<unknown> | void;
  onMarkAllRead: () => Promise<unknown> | void;
}

const STATUS_TABS: Array<{ id: "unread" | "all"; label: string }> = [
  { id: "unread", label: "Belum Dibaca" },
  { id: "all", label: "Semua" },
];

const CATEGORY_META: Record<
  NotificationCategory,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeClass: string;
  }
> = {
  chat: {
    label: "Chat",
    icon: MessageSquare,
    badgeClass: "bg-info-subtle text-info",
  },
  request: {
    label: "Project",
    icon: FolderKanban,
    badgeClass: "bg-secondary text-foreground",
  },
  asset: {
    label: "Asset",
    icon: FolderArchive,
    badgeClass: "bg-warning-subtle text-warning",
  },
  release: {
    label: "Rilis",
    icon: Package,
    badgeClass: "bg-success-subtle text-success",
  },
  billing: {
    label: "Tagihan",
    icon: CreditCard,
    badgeClass: "bg-warning-subtle text-warning",
  },
  feedback: {
    label: "Masukan",
    icon: MessageSquareText,
    badgeClass: "bg-info-subtle text-info",
  },
  maintenance: {
    label: "Aplikasi",
    icon: Server,
    badgeClass: "bg-info-subtle text-info",
  },
  system: {
    label: "Sistem",
    icon: Bell,
    badgeClass: "bg-secondary text-muted-foreground",
  },
};

function formatRelativeID(iso?: string | null): string {
  if (!iso) return "-";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "-";
  const diffSec = Math.round((Date.now() - ms) / 1000);
  if (diffSec < 45) return "Baru saja";
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays <= 6) return `${diffDays} hari lalu`;
  return formatDateTimeID(iso);
}

export function NotificationsInboxView({
  notifications,
  total,
  unreadCount,
  byCategory = {},
  page,
  perPage,
  isStaff,
  isAdmin = false,
  orgs = [],
  statusFilter,
  categoryFilter,
  orgFilter,
  searchQuery,
  isLoading,
  isError,
  markingId,
  isMarkingAll = false,
  announcement = "",
  soundEnabled = true,
  onToggleSound,
  onStatusFilterChange,
  onCategoryFilterChange,
  onOrgFilterChange,
  onSearchQueryChange,
  onPageChange,
  onResetFilters,
  onRetry,
  onOpenNotification,
  onMarkRead,
  onMarkAllRead,
}: NotificationsInboxViewProps) {
  const orgSelectId = React.useId();
  const searchInputId = React.useId();

  const categoryOptions = React.useMemo<
    Array<{ id: NotificationCategory | "all"; label: string }>
  >(() => {
    if (isAdmin) {
      return [
        { id: "all", label: "Semua Kategori" },
        { id: "feedback", label: "Masukan" },
        { id: "billing", label: "Tagihan" },
        { id: "system", label: "Sistem" },
      ];
    }
    if (isStaff) {
      return [
        { id: "all", label: "Semua Kategori" },
        { id: "chat", label: "Chat" },
        { id: "request", label: "Project" },
        { id: "asset", label: "Asset" },
        { id: "maintenance", label: "Aplikasi" },
      ];
    }
    return [
      { id: "all", label: "Semua Kategori" },
      { id: "chat", label: "Chat" },
      { id: "request", label: "Project" },
      { id: "asset", label: "Asset" },
      { id: "maintenance", label: "Aplikasi" },
      { id: "billing", label: "Tagihan" },
    ];
  }, [isAdmin, isStaff]);

  const hasSecondaryFilters =
    categoryFilter !== "all" ||
    (isStaff && orgFilter !== "all") ||
    searchQuery.trim() !== "";

  return (
    <div className="w-full max-w-4xl mx-auto py-4 space-y-5">
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-start sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              Notifikasi
            </h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold tabular-nums">
                {unreadCount} belum dibaca
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {isAdmin
              ? "Pantau keluhan & masukan pengguna, bukti pembayaran, dan notifikasi sistem portal."
              : isStaff
              ? "Pantau pesan chat klien, pembaruan project, aset, dan pengajuan deploy dari seluruh klien."
              : "Pantau balasan tim GiLabs, progres project, status aplikasi, dan pembaruan tagihan Anda."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onToggleSound && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={soundEnabled}
              onClick={onToggleSound}
              className="min-h-11 gap-1.5 cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              )}
              <span>{soundEnabled ? "Suara Aktif" : "Suara Mati"}</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={unreadCount === 0 || isMarkingAll}
            onClick={() => void onMarkAllRead()}
            className="min-h-11 gap-1.5 cursor-pointer"
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            <span>{isMarkingAll ? "Memproses..." : "Tandai semua dibaca"}</span>
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter status notifikasi"
          >
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onStatusFilterChange(tab.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer min-h-11 sm:min-h-9",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary-hover"
                  )}
                >
                  {tab.label}
                  {tab.id === "unread" && unreadCount > 0 ? ` (${unreadCount})` : ""}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isStaff && orgs.length > 0 && (
              <div>
                <label htmlFor={orgSelectId} className="sr-only">
                  Filter klien
                </label>
                <select
                  id={orgSelectId}
                  value={orgFilter}
                  onChange={(e) => onOrgFilterChange(e.target.value)}
                  className="native-select h-9 text-xs min-h-11 sm:min-h-9"
                >
                  <option value="all">Semua Klien</option>
                  {orgs.map((org) => (
                    <option key={org.org_id} value={org.org_id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="relative min-w-48 flex-1 sm:flex-initial">
              <label htmlFor={searchInputId} className="sr-only">
                Cari notifikasi
              </label>
              <Search
                className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <Input
                id={searchInputId}
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="Cari notifikasi..."
                className="pl-8 h-9 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
          role="group"
          aria-label="Filter kategori notifikasi"
        >
          {categoryOptions.map((cat) => {
            const active = categoryFilter === cat.id;
            const catUnread = cat.id !== "all" ? byCategory[cat.id] ?? 0 : 0;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => onCategoryFilterChange(cat.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer shrink-0 min-h-10 sm:min-h-8",
                  active
                    ? "bg-secondary text-foreground border border-border-strong font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40 border border-transparent"
                )}
              >
                <span>{cat.label}</span>
                {catUnread > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-info-subtle text-info text-xs font-semibold tabular-nums">
                    {catUnread}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content States */}
      {isLoading ? (
        <div className="space-y-2.5" aria-busy="true" aria-label="Memuat daftar notifikasi">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="threads-container p-4 flex items-start gap-3">
              <Skeleton className="h-9 w-9 rounded-xl shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-24 rounded-full" />
                  <Skeleton className="h-3 w-20 rounded" />
                </div>
                <Skeleton className="h-4 w-3/5 rounded" />
                <Skeleton className="h-3.5 w-4/5 rounded" />
              </div>
              <Skeleton className="h-8 w-24 rounded-xl shrink-0" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="threads-container p-8 text-center space-y-3" role="alert">
          <p className="text-sm font-semibold text-foreground">
            Gagal memuat daftar notifikasi
          </p>
          <p className="text-xs text-muted-foreground">
            Terjadi gangguan saat mengambil data inbox notifikasi. Silakan coba lagi.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            Coba Lagi
          </Button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="threads-container p-10 text-center space-y-3">
          <div className="mx-auto h-10 w-10 rounded-full bg-secondary flex items-center justify-center">
            <Bell className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">
              {hasSecondaryFilters
                ? "Tidak ada notifikasi yang cocok"
                : statusFilter === "unread"
                ? "Semua notifikasi sudah dibaca"
                : "Belum ada notifikasi"}
            </p>
            <p className="text-xs text-muted-foreground">
              {hasSecondaryFilters
                ? "Coba ubah kata kunci atau filter kategori/klien untuk melihat notifikasi lainnya."
                : statusFilter === "unread"
                ? isAdmin
                  ? "Inbox Anda bersih. Masukan pengguna dan pembaruan pembayaran akan muncul otomatis di sini."
                  : "Inbox Anda bersih. Pembaruan chat dan project baru akan muncul otomatis di sini."
                : isAdmin
                ? "Masukan pengguna, bukti pembayaran, dan pembaruan sistem akan tercatat di sini."
                : "Aktivitas chat, pembaruan project, dan informasi penting akan tercatat di sini."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {hasSecondaryFilters ? (
              <Button type="button" variant="outline" size="sm" onClick={onResetFilters}>
                Reset Filter
              </Button>
            ) : statusFilter === "unread" ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onStatusFilterChange("all")}
              >
                Lihat Semua Riwayat
              </Button>
            ) : (
              <Link
                href={isAdmin ? "/admin/feedback" : "/workspace"}
                className="inline-flex items-center gap-1.5 rounded-xl bg-secondary px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary-hover cursor-pointer"
              >
                {isAdmin ? "Buka Masukan" : "Buka Workspace"}
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((item) => {
            const meta = CATEGORY_META[item.category] ?? CATEGORY_META.system;
            const CategoryIcon = meta.icon;
            const isUnread = !item.read_at;
            const isMarking = markingId === item.id;
            const isGroupedChat = item.category === "chat" && item.unread_count > 1;

            return (
              <article
                key={item.id}
                className={cn(
                  "threads-container p-4 transition-colors",
                  isUnread
                    ? "bg-surface-raised border-border-strong"
                    : "bg-background opacity-85 hover:opacity-100"
                )}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void onOpenNotification(item)}
                    className="flex-1 min-w-0 flex items-start gap-3 text-left cursor-pointer group"
                  >
                    <div
                      className={cn(
                        "h-9 w-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5",
                        meta.badgeClass
                      )}
                    >
                      <CategoryIcon className="h-4 w-4" aria-hidden="true" />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isUnread && (
                          <span
                            className="h-2 w-2 rounded-full bg-info shrink-0"
                            aria-label="Belum dibaca"
                          />
                        )}
                        {isStaff && item.org_name_snapshot && (
                          <span className="px-2 py-0.5 rounded-full bg-secondary text-foreground text-xs font-medium truncate max-w-44">
                            {item.org_name_snapshot}
                          </span>
                        )}
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-xs font-medium",
                            meta.badgeClass
                          )}
                        >
                          {meta.label}
                        </span>
                        {isGroupedChat && (
                          <span className="px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold tabular-nums">
                            {item.unread_count} pesan baru
                          </span>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {formatRelativeID(item.updated_at || item.created_at)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <h2
                          className={cn(
                            "text-sm truncate group-hover:underline underline-offset-2",
                            isUnread ? "font-semibold text-foreground" : "font-medium text-foreground"
                          )}
                        >
                          {item.title}
                        </h2>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-muted-foreground shrink-0 opacity-70 group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </div>

                      {item.body_preview && (
                        <p className="text-xs text-muted-foreground line-clamp-2 break-words">
                          {item.actor_name ? (
                            <span className="font-medium text-foreground/90">
                              {item.actor_name}:{" "}
                            </span>
                          ) : null}
                          {item.body_preview}
                        </p>
                      )}
                    </div>
                  </button>

                  {isUnread && (
                    <div className="flex items-center justify-end shrink-0">
                      <button
                        type="button"
                        disabled={isMarking}
                        onClick={() => void onMarkRead(item)}
                        aria-label={`Tandai notifikasi ${item.title} dibaca`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-secondary text-xs font-medium text-foreground hover:bg-secondary-hover cursor-pointer disabled:opacity-50 min-h-11 sm:min-h-9"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isMarking ? "Menyimpan..." : "Tandai dibaca"}</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!isLoading && !isError && total > perPage && (
        <PaginationBar
          page={page}
          perPage={perPage}
          total={total}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
}

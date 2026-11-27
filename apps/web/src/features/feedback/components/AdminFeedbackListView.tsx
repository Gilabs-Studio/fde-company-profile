import * as React from "react";
import { Check, Inbox, RotateCcw, Search } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationBar } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import { formatDateTimeID } from "@/shared/lib/format";
import type {
  FeedbackCategory,
  FeedbackItem,
  FeedbackStatus,
} from "../types/feedback.types";

export interface AdminFeedbackListViewProps {
  feedbacks: FeedbackItem[];
  total: number;
  unreadCount: number;
  page: number;
  perPage: number;
  statusFilter: FeedbackStatus | "all";
  categoryFilter: FeedbackCategory | "all";
  searchQuery: string;
  isLoading: boolean;
  isError: boolean;
  updatingId?: string | null;
  onStatusFilterChange: (status: FeedbackStatus | "all") => void;
  onCategoryFilterChange: (category: FeedbackCategory | "all") => void;
  onSearchQueryChange: (q: string) => void;
  onPageChange: (page: number) => void;
  onResetFilters: () => void;
  onRetry: () => void;
  onToggleReadStatus: (item: FeedbackItem) => Promise<unknown> | void;
}

const STATUS_TABS: Array<{ id: FeedbackStatus | "all"; label: string }> = [
  { id: "all", label: "Semua" },
  { id: "unread", label: "Belum Dibaca" },
  { id: "read", label: "Sudah Dibaca" },
];

const CATEGORY_LABELS: Record<string, string> = {
  saran: "Saran Fitur",
  bug: "Kendala / Bug",
  pengalaman: "Tampilan & Kemudahan",
  lainnya: "Lainnya",
};

const ROLE_LABELS: Record<string, string> = {
  client_owner: "Owner Klien",
  client_member: "Anggota Klien",
  staff_engineer: "Engineer",
  staff_admin: "Admin",
};

export function AdminFeedbackListView({
  feedbacks,
  total,
  unreadCount,
  page,
  perPage,
  statusFilter,
  categoryFilter,
  searchQuery,
  isLoading,
  isError,
  updatingId,
  onStatusFilterChange,
  onCategoryFilterChange,
  onSearchQueryChange,
  onPageChange,
  onResetFilters,
  onRetry,
  onToggleReadStatus,
}: AdminFeedbackListViewProps) {
  const categorySelectId = React.useId();
  const searchInputId = React.useId();
  const hasActiveFilters =
    statusFilter !== "all" || categoryFilter !== "all" || searchQuery.trim() !== "";

  return (
    <div className="w-full max-w-4xl mx-auto py-4 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              Masukan Pengguna
            </h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-warning-subtle text-warning text-xs font-semibold tabular-nums">
                {unreadCount} belum dibaca
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Daftar masukan dari klien dan tim internal untuk evaluasi produk portal GiLabs.
          </p>
        </div>
      </div>

      <search className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter status masukan">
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
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div>
            <label htmlFor={categorySelectId} className="sr-only">
              Filter kategori masukan
            </label>
            <select
              id={categorySelectId}
              value={categoryFilter}
              onChange={(e) =>
                onCategoryFilterChange(e.target.value as FeedbackCategory | "all")
              }
              className="native-select w-full sm:w-auto min-h-11 sm:min-h-9"
            >
              <option value="all">Semua Kategori</option>
              <option value="saran">Saran Fitur</option>
              <option value="bug">Kendala / Bug</option>
              <option value="pengalaman">Tampilan & Kemudahan</option>
              <option value="lainnya">Lainnya</option>
            </select>
          </div>

          <div className="relative min-w-0 sm:w-56">
            <label htmlFor={searchInputId} className="sr-only">
              Cari isi atau pengirim masukan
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
              placeholder="Cari masukan atau nama..."
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="pl-8 min-h-11 sm:min-h-9"
            />
          </div>
        </div>
      </search>

      {isLoading ? (
        <div className="space-y-2.5" aria-busy="true" aria-label="Memuat daftar masukan">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="threads-container p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-4 w-48 rounded" />
                <Skeleton className="h-6 w-24 rounded-full" />
              </div>
              <Skeleton className="h-3.5 w-full rounded" />
              <Skeleton className="h-3.5 w-2/3 rounded" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="threads-container p-8 text-center space-y-3">
          <p className="text-xs text-destructive">Gagal memuat daftar masukan pengguna.</p>
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            Coba Lagi
          </Button>
        </div>
      ) : feedbacks.length === 0 ? (
        <div className="threads-container p-10 text-center space-y-3">
          <div className="mx-auto h-9 w-9 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
            <Inbox className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="text-sm font-semibold text-foreground">
            {hasActiveFilters ? "Tidak ada masukan yang cocok" : "Belum ada masukan masuk"}
          </div>
          <p className="text-xs text-muted-foreground">
            {hasActiveFilters
              ? "Ubah kata kunci pencarian atau reset filter untuk melihat seluruh masukan."
              : "Masukan yang dikirim oleh klien atau tim akan tampil di sini."}
          </p>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onResetFilters}
              className="min-h-11 sm:min-h-9"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
              <span>Reset Filter</span>
            </Button>
          )}
        </div>
      ) : (
        <>
          <ul className="space-y-2.5" aria-label="Daftar Masukan Pengguna">
            {feedbacks.map((item) => {
              const isUnread = item.status === "unread";
              const isMutating = updatingId === item.id;
              return (
                <li
                  key={item.id}
                  className={cn(
                    "cv-auto-item threads-container p-4 space-y-3 transition-colors",
                    isUnread && "bg-card"
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {item.user_name_snapshot || "Pengguna"}
                        </span>
                        {item.user_email_snapshot && (
                          <span className="text-xs text-muted-foreground">
                            {item.user_email_snapshot}
                          </span>
                        )}
                        {item.user_role_snapshot && (
                          <span className="px-2 py-0.5 rounded-full bg-secondary text-xs text-muted-foreground">
                            {ROLE_LABELS[item.user_role_snapshot] || item.user_role_snapshot}
                          </span>
                        )}
                        {item.org_id && item.org_name_snapshot && (
                          <Link
                            href={`/clients/${item.org_id}`}
                            className="px-2 py-0.5 rounded-full bg-info-subtle text-info text-xs font-medium hover:underline cursor-pointer"
                          >
                            {item.org_name_snapshot}
                          </Link>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="px-2 py-0.5 rounded-full bg-secondary text-foreground font-medium">
                          {CATEGORY_LABELS[item.category] || item.category}
                        </span>
                        <span>•</span>
                        <span className="tabular-nums">
                          {formatDateTimeID(item.created_at)}
                        </span>
                        {isUnread && (
                          <>
                            <span>•</span>
                            <span className="font-semibold text-warning">Belum dibaca</span>
                          </>
                        )}
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant={isUnread ? "default" : "outline"}
                      size="sm"
                      disabled={isMutating}
                      isLoading={isMutating}
                      onClick={() => void onToggleReadStatus(item)}
                      className="min-h-11 sm:min-h-8 shrink-0"
                    >
                      <Check className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                      <span>{isUnread ? "Tandai Dibaca" : "Tandai Belum Dibaca"}</span>
                    </Button>
                  </div>

                  <p className="text-sm text-foreground/90 whitespace-pre-wrap break-words leading-relaxed">
                    {item.message}
                  </p>
                </li>
              );
            })}
          </ul>

          <PaginationBar
            page={page}
            perPage={perPage}
            total={total}
            onPageChange={onPageChange}
            ariaLabel="Navigasi halaman masukan"
            itemLabel="masukan"
          />
        </>
      )}
    </div>
  );
}

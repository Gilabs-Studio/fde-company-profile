"use client";

import * as React from "react";
import { useRouter } from "@/i18n/routing";
import { AppShell } from "@/components/layout/AppShell";
import {
  isNotificationSoundEnabled,
  playNotificationSound,
  setNotificationSoundEnabled,
} from "@/shared/lib/notificationSound";
import { NotificationsPageSkeleton } from "@/components/layout/PageSkeletons";
import { useSession } from "@/app/session";
import {
  NotificationsInboxView,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationSummary,
  useNotificationsList,
  useNotificationsUIStore,
  type InAppNotification,
} from "@/features/notifications";
import { useStaffOrgs } from "@/features/clients";
import { useWorkspaceOrgs } from "@/features/workspace";

function NotificationsPageContent() {
  const router = useRouter();
  const { user } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const isAdmin = user?.staff_role === "staff_admin";
  const isEngineer = isStaff && !isAdmin;

  const {
    statusFilter,
    categoryFilter,
    orgFilter,
    searchQuery,
    page,
    setStatusFilter,
    setCategoryFilter,
    setOrgFilter,
    setSearchQuery,
    setPage,
    resetFilters,
  } = useNotificationsUIStore();

  const perPage = 20;

  const { orgs: workspaceOrgs } = useWorkspaceOrgs(isEngineer);
  const staffOrgsQuery = useStaffOrgs(
    { real_orgs: true, page: 1, per_page: 100 },
    { enabled: isAdmin }
  );
  const orgOptions = React.useMemo(() => {
    if (isAdmin) {
      return staffOrgsQuery.orgs
        .map((o) => ({ org_id: o.id, name: o.name }))
        .sort((a, b) => a.name.localeCompare(b.name, "id"));
    }
    return workspaceOrgs
      .map((o) => ({ org_id: o.org_id, name: o.name }))
      .sort((a, b) => a.name.localeCompare(b.name, "id"));
  }, [isAdmin, staffOrgsQuery.orgs, workspaceOrgs]);

  const summaryQuery = useNotificationSummary({ enabled: Boolean(user) });
  const listQuery = useNotificationsList(
    {
      status: statusFilter,
      category: categoryFilter,
      org_id: isStaff ? orgFilter : undefined,
      q: searchQuery.trim() || undefined,
      page,
      per_page: perPage,
    },
    { enabled: Boolean(user) }
  );

  const { markRead, markingId } = useMarkNotificationRead();
  const { markAllRead, isPending: isMarkingAll } = useMarkAllNotificationsRead();
  const [announcement, setAnnouncement] = React.useState("");

  const handleOpenNotification = React.useCallback(
    async (item: InAppNotification) => {
      if (!item.read_at) {
        try {
          await markRead(item.id);
          setAnnouncement(`Membuka ${item.title}. Notifikasi ditandai dibaca.`);
        } catch {
          // Tetap lanjutkan navigasi meskipun penandaan dibaca gagal sementara
        }
      }
      router.push(item.target_url || "/dashboard");
    },
    [markRead, router]
  );

  const handleMarkRead = React.useCallback(
    async (item: InAppNotification) => {
      await markRead(item.id);
      setAnnouncement(`Notifikasi "${item.title}" ditandai sudah dibaca.`);
    },
    [markRead]
  );

  const [soundEnabled, setSoundEnabled] = React.useState(true);

  React.useEffect(() => {
    setSoundEnabled(isNotificationSoundEnabled());
  }, []);

  const handleToggleSound = React.useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      setNotificationSoundEnabled(next);
      if (next) {
        playNotificationSound();
      }
      setAnnouncement(next ? "Suara notifikasi diaktifkan." : "Suara notifikasi dimatikan.");
      return next;
    });
  }, []);

  const handleMarkAllRead = React.useCallback(async () => {
    await markAllRead({
      category: categoryFilter !== "all" ? categoryFilter : undefined,
      org_id: isStaff && orgFilter !== "all" ? orgFilter : undefined,
    });
    setAnnouncement("Semua notifikasi yang cocok telah ditandai sudah dibaca.");
  }, [categoryFilter, isStaff, markAllRead, orgFilter]);

  return (
    <AppShell isStaff={isStaff}>
      <NotificationsInboxView
        notifications={listQuery.notifications}
        total={listQuery.meta?.total ?? listQuery.notifications.length}
        unreadCount={summaryQuery.summary.unread_count}
        byCategory={summaryQuery.summary.by_category}
        page={page}
        perPage={perPage}
        isStaff={isStaff}
        isAdmin={isAdmin}
        orgs={orgOptions}
        statusFilter={statusFilter}
        categoryFilter={categoryFilter}
        orgFilter={orgFilter}
        searchQuery={searchQuery}
        isLoading={listQuery.isLoading}
        isError={listQuery.isError}
        markingId={markingId}
        isMarkingAll={isMarkingAll}
        announcement={announcement}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onStatusFilterChange={setStatusFilter}
        onCategoryFilterChange={setCategoryFilter}
        onOrgFilterChange={setOrgFilter}
        onSearchQueryChange={setSearchQuery}
        onPageChange={setPage}
        onResetFilters={resetFilters}
        onRetry={() => {
          void listQuery.refetch();
          void summaryQuery.refetch();
        }}
        onOpenNotification={handleOpenNotification}
        onMarkRead={handleMarkRead}
        onMarkAllRead={handleMarkAllRead}
      />
    </AppShell>
  );
}

export function NotificationsPage() {
  return (
    <React.Suspense
      fallback={
        <AppShell>
          <NotificationsPageSkeleton />
        </AppShell>
      }
    >
      <NotificationsPageContent />
    </React.Suspense>
  );
}

"use client";

import * as React from 'react';
import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { ClientDetailPageSkeleton } from '@/components/layout/PageSkeletons';
import { useSession } from '@/app/session';
import {
  AssetsDriveView,
  assetsService,
  useAssets,
  useAssetsSummary,
  useExpireAsset,
  useUploadAsset,
  type AssetCategory,
  type AssetItem,
  type UploadAssetPayload,
} from '@/features/assets';

const AssetPreviewModal = dynamic(
  () => import('@/features/assets').then((m) => m.AssetPreviewModal),
  { ssr: false }
);
const UploadDeliverableModal = dynamic(
  () => import('@/features/assets').then((m) => m.UploadDeliverableModal),
  { ssr: false }
);
import { useStaffClientOverviews } from '@/features/billing';
import {
  StaffClientDetailView,
  useStaffOrgDetail,
  useStaffOrgMembers,
  type StaffClientDirectoryItem,
  type StaffClientProjectItem,
} from '@/features/clients';
import { useRequests, type RequestItem } from '@/features/requests';
import { useWorkspaceChat, useWorkspaceUIStore } from '@/features/workspace';
import { computeTodaySlotSummary } from '@/shared/lib/slotCapacity';

function ClientDetailPageContent() {
  const params = useParams<{ id: string }>();
  const orgId = typeof params?.id === 'string' ? params.id : '';
  const { user } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const isAdmin = user?.staff_role === 'staff_admin';
  const isEngineer = isStaff && !isAdmin;
  const { setSelectedStaffOrgId, setActiveChannel } = useWorkspaceUIStore();

  React.useEffect(() => {
    if (isStaff && orgId) {
      setSelectedStaffOrgId(orgId);
    }
  }, [isStaff, orgId, setSelectedStaffOrgId]);

  const orgDetail = useStaffOrgDetail(orgId, { enabled: isStaff && Boolean(orgId) });
  const orgMembers = useStaffOrgMembers(orgId, { enabled: isStaff && Boolean(orgId) });
  const billingOverviews = useStaffClientOverviews(
    { status: 'all', page: 1, per_page: 100 },
    { enabled: isStaff && Boolean(orgId) }
  );

  const { requests, isLoading: isRequestsLoading } = useRequests(
    { sort: 'position_asc', exclude_cancelled: true, per_page: 100 },
    orgId ? ({ staff: true, orgId } as const) : undefined,
    { enabled: isEngineer && Boolean(orgId) }
  );

  const clientItem = React.useMemo<StaffClientDirectoryItem | null>(() => {
    if (!orgDetail.org) return null;
    const ov = billingOverviews.clients.find((c) => c.org_id === orgDetail.org?.id);
    return {
      org_id: orgDetail.org.id,
      name: orgDetail.org.name,
      slug: orgDetail.org.slug,
      org_status: orgDetail.org.status,
      active_slot_limit: orgDetail.org.active_slot_limit,
      subscription_status: ov?.subscription_status || 'none',
      plan_name: ov?.plan_name,
      price_idr: ov?.price_idr,
      days_remaining: ov?.days_remaining,
      period_start: ov?.current_period_start,
      period_end: ov?.current_period_end,
      created_at: orgDetail.org.created_at,
    };
  }, [billingOverviews.clients, orgDetail.org]);

  const projectItems = React.useMemo<StaffClientProjectItem[]>(
    () =>
      (requests || [])
        .filter((r: RequestItem) => r.status !== 'cancelled')
        .map((r: RequestItem) => ({
          id: r.id,
          request_number: r.request_number ?? 0,
          title: r.title || '',
          status: r.status,
          kind: r.kind,
          priority: r.priority,
          ui_style: r.ui_style,
          ui_style_note: r.ui_style_note,
          color_theme: r.color_theme,
          secondary_color: r.secondary_color,
          accent_color: r.accent_color,
          estimated_duration: r.estimated_duration,
          roadmap_done: r.roadmap_items?.filter((m) => m.done).length ?? 0,
          roadmap_total: r.roadmap_items?.length ?? 0,
        })),
    [requests]
  );

  const todaySlotSummary = React.useMemo(
    () => computeTodaySlotSummary(requests || [], clientItem?.active_slot_limit ?? 0),
    [clientItem?.active_slot_limit, requests]
  );

  const projectOptions = React.useMemo(
    () =>
      (requests || []).map((r) => ({
        id: r.id,
        title: `${r.formatted_number || `REQ-${r.request_number}`} · ${r.title}`,
        org_id: r.org_id,
      })),
    [requests]
  );

  // Scoped assets state for this client detail page
  const [viewMode, setViewMode] = React.useState<'list' | 'grid'>('list');
  const [selectedRequestRef, setSelectedRequestRef] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState<AssetCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'active' | 'expired'>('all');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [assetPage, setAssetPage] = React.useState(1);
  const [isUploadOpen, setIsUploadOpen] = React.useState(false);
  const [uploadCategory, setUploadCategory] = React.useState<AssetCategory>('source_code');
  const [previewAsset, setPreviewAsset] = React.useState<AssetItem | null>(null);

  const assetsQuery = useAssets(
    {
      org_id: orgId,
      category: categoryFilter,
      status: statusFilter,
      request_ref: selectedRequestRef || undefined,
      q: searchQuery || undefined,
      page: assetPage,
      per_page: 20,
    },
    isStaff,
    { enabled: isEngineer && Boolean(orgId) }
  );

  const summaryQuery = useAssetsSummary(isStaff, orgId, {
    enabled: isEngineer && Boolean(orgId),
  });

  const { uploadAsset, isUploading, uploadError } = useUploadAsset(isStaff);
  const { expireAsset, isExpiring } = useExpireAsset();
  const { sendMessage } = useWorkspaceChat('general', {
    isStaff,
    orgId,
  });

  const handleUploadSubmit = async (payload: UploadAssetPayload) => {
    const uploaded = await uploadAsset({ ...payload, org_id: orgId });
    setIsUploadOpen(false);
    void summaryQuery.refetch();

    if (uploaded.request_ref && uploaded.category === 'source_code' && isStaff) {
      try {
        await sendMessage({
          channel: `req:${uploaded.request_ref}`,
          request_ref: uploaded.request_ref,
          request_title_snapshot: uploaded.request_title_snapshot || '',
          body: `Source Code Delivered${uploaded.version_label ? ` (${uploaded.version_label})` : ''}\n${uploaded.note ? `${uploaded.note}\n` : ''}Tersedia di menu Asset.`,
          attachments: [
            {
              asset_id: uploaded.id,
              original_name: uploaded.original_name,
              mime_type: uploaded.mime_type,
              size_bytes: uploaded.size_bytes,
              category: uploaded.category,
              version_label: uploaded.version_label || '',
              expires_at: uploaded.expires_at,
              db_purge_at: uploaded.db_purge_at,
            },
          ],
          orgIdOverride: orgId,
        });
      } catch {
        // Asset already stored
      }
    }
  };

  return (
    <AppShell
      isStaff={isStaff}
      selectedOrgId={orgId}
      activeClientName={clientItem?.name}
      projects={isAdmin ? [] : requests}
    >
      <StaffClientDetailView
        client={clientItem}
        members={orgMembers.members}
        invites={orgMembers.invites}
        projects={isAdmin ? [] : projectItems}
        todaySlotSummary={isAdmin ? undefined : todaySlotSummary}
        showProjectsSection={!isAdmin}
        isLoading={orgDetail.isLoading || (isEngineer && isRequestsLoading)}
        isError={orgDetail.isError}
        onRetry={() => {
          void orgDetail.refetch();
          void orgMembers.refetch();
        }}
        onOpenProjectWorkspace={
          isEngineer
            ? (projectId) => {
                setSelectedStaffOrgId(orgId);
                setActiveChannel(`req:${projectId}`);
              }
            : undefined
        }
        onOpenUploadProof={
          isEngineer
            ? () => {
                setUploadCategory('feature_proof');
                setIsUploadOpen(true);
              }
            : undefined
        }
        onOpenDeliverSource={
          isEngineer
            ? () => {
                setUploadCategory('source_code');
                setIsUploadOpen(true);
              }
            : undefined
        }
        assetsSlot={
          isEngineer ? (
            <AssetsDriveView
              embedded
              isStaff={isStaff}
              assets={assetsQuery.assets}
              total={assetsQuery.meta?.total ?? assetsQuery.assets.length}
              page={assetPage}
              perPage={20}
              summary={summaryQuery.summary}
              projectOptions={projectOptions}
              isLoading={assetsQuery.isLoading}
              isError={assetsQuery.isError}
              onRetry={() => {
                void assetsQuery.refetch();
                void summaryQuery.refetch();
              }}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              selectedOrgId={orgId}
              onSelectOrgId={() => {}}
              selectedRequestRef={selectedRequestRef}
              onSelectRequestRef={(ref) => {
                setSelectedRequestRef(ref);
                setAssetPage(1);
              }}
              categoryFilter={categoryFilter}
              onCategoryFilterChange={(cat) => {
                setCategoryFilter(cat);
                setAssetPage(1);
              }}
              statusFilter={statusFilter}
              onStatusFilterChange={(st) => {
                setStatusFilter(st);
                setAssetPage(1);
              }}
              searchQuery={searchQuery}
              onSearchQueryChange={(q) => {
                setSearchQuery(q);
                setAssetPage(1);
              }}
              onPageChange={setAssetPage}
              onOpenUploadModal={(cat) => {
                setUploadCategory(cat);
                setIsUploadOpen(true);
              }}
              onSelectAsset={setPreviewAsset}
              getContentUrl={(assetId) => assetsService.getContentUrl(assetId, isStaff)}
            />
          ) : undefined
        }
      />

      {isEngineer && (
        <>
          <UploadDeliverableModal
            isOpen={isUploadOpen}
            isStaff={isStaff}
            initialCategory={uploadCategory}
            defaultOrgId={orgId}
            defaultRequestRef={selectedRequestRef}
            orgOptions={summaryQuery.summary?.org_folders ?? []}
            projectOptions={projectOptions}
            policy={summaryQuery.summary?.policy}
            isUploading={isUploading}
            errorMessage={uploadError}
            onClose={() => setIsUploadOpen(false)}
            onSubmit={handleUploadSubmit}
          />

          <AssetPreviewModal
            asset={previewAsset}
            isStaff={isStaff}
            contentUrl={previewAsset ? assetsService.getContentUrl(previewAsset.id, isStaff) : null}
            onClose={() => setPreviewAsset(null)}
            onExpireNow={
              isStaff
                ? async (assetId) => {
                    const updated = await expireAsset(assetId);
                    setPreviewAsset(updated);
                    void summaryQuery.refetch();
                  }
                : undefined
            }
            isExpiring={isExpiring}
          />
        </>
      )}
    </AppShell>
  );
}

export function ClientDetailPage() {
  return (
    <React.Suspense
      fallback={
        <AppShell isStaff>
          <ClientDetailPageSkeleton />
        </AppShell>
      }
    >
      <ClientDetailPageContent />
    </React.Suspense>
  );
}

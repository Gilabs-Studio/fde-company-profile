"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { AssetsPageSkeleton } from "@/components/layout/PageSkeletons";
import { useSession } from "@/app/session";
import { useStaffClientOverviews } from "@/features/billing";
import { useRequests } from "@/features/requests";
import { useWorkspaceChat } from "@/features/workspace";
import {
  AssetsDriveView,
  assetsService,
  useAssets,
  useAssetsSummary,
  useExpireAsset,
  useUploadAsset,
  type AssetCategory,
  type AssetItem,
  type ClientFolderItem,
  type UploadAssetPayload,
} from "@/features/assets";
import { useAssetsUIStore } from "@/features/assets";

const UploadDeliverableModal = dynamic(
  () => import("@/features/assets").then((m) => m.UploadDeliverableModal),
  { ssr: false }
);
const AssetPreviewModal = dynamic(
  () => import("@/features/assets").then((m) => m.AssetPreviewModal),
  { ssr: false }
);

function AssetsPageContent() {
  const searchParams = useSearchParams();
  const orgParam = searchParams.get("org") || "";
  const requestParam = searchParams.get("request") || "";
  const { user, organization } = useSession();
  const isStaff = Boolean(user?.staff_role);

  const {
    viewMode,
    selectedOrgId,
    selectedRequestRef,
    categoryFilter,
    statusFilter,
    searchQuery,
    page,
    clientActivityFilter,
    clientSort,
    clientSearchQuery,
    clientPage,
    setViewMode,
    setSelectedOrgId,
    setSelectedRequestRef,
    setCategoryFilter,
    setStatusFilter,
    setSearchQuery,
    setPage,
    setClientActivityFilter,
    setClientSort,
    setClientSearchQuery,
    setClientPage,
    applyDeepLink,
  } = useAssetsUIStore();

  const lastAppliedDeepLinkRef = React.useRef("");
  React.useEffect(() => {
    if (!requestParam && !orgParam) return;
    if (!user) return;
    const key = `${isStaff ? orgParam : ""}|${requestParam}`;
    if (lastAppliedDeepLinkRef.current === key) return;
    lastAppliedDeepLinkRef.current = key;
    applyDeepLink(isStaff ? orgParam : "", requestParam);
  }, [applyDeepLink, isStaff, orgParam, requestParam, user]);

  const [uploadCategory, setUploadCategory] = React.useState<AssetCategory>(
    isStaff ? "source_code" : "client_reference"
  );
  const [isUploadOpen, setIsUploadOpen] = React.useState(false);
  const [previewAsset, setPreviewAsset] = React.useState<AssetItem | null>(null);

  const perPage = 20;

  const { assets, meta, isLoading, isError, refetch } = useAssets(
    {
      org_id: isStaff ? selectedOrgId || undefined : undefined,
      category: categoryFilter,
      status: statusFilter,
      request_ref: selectedRequestRef || undefined,
      q: searchQuery || undefined,
      page,
      per_page: perPage,
    },
    isStaff,
    { enabled: Boolean(user) }
  );

  const {
    summary,
    refetch: refetchSummary,
  } = useAssetsSummary(
    isStaff,
    isStaff ? selectedOrgId || undefined : undefined,
    { enabled: Boolean(user) }
  );

  const billingOverviews = useStaffClientOverviews(
    { status: "all", page: 1, per_page: 100 },
    { enabled: isStaff }
  );

  const clientFolders = React.useMemo<ClientFolderItem[]>(() => {
    if (!isStaff) return [];
    const subActiveMap = new Map(
      billingOverviews.clients.map((c) => [c.org_id, c] as const)
    );
    return (summary?.org_folders ?? []).map((f) => {
      const orgId = f.org_id || f.key;
      const ov = subActiveMap.get(orgId);
      const orgActive = f.org_status ? f.org_status === "active" : true;
      const isActive = ov ? orgActive && ov.subscription_status === "active" : orgActive;
      return {
        org_id: orgId,
        label: f.label,
        slug: f.org_slug,
        is_active: isActive,
        item_count: f.item_count,
        total_bytes: f.total_bytes,
        latest_at: f.latest_at,
        plan_name: ov?.plan_name,
      };
    });
  }, [billingOverviews.clients, isStaff, summary?.org_folders]);

  const requestScope = React.useMemo(
    () =>
      isStaff
        ? ({ staff: true, orgId: selectedOrgId || "" } as const)
        : organization?.id
        ? ({ client: true } as const)
        : undefined,
    [isStaff, organization?.id, selectedOrgId]
  );

  const { requests } = useRequests(
    { exclude_cancelled: true, per_page: 100 },
    requestScope,
    { enabled: Boolean(requestScope) }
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

  const { uploadAsset, isUploading, uploadError } = useUploadAsset(isStaff);
  const { expireAsset, isExpiring } = useExpireAsset();

  const { sendMessage } = useWorkspaceChat("general", {
    isStaff,
    orgId: isStaff ? selectedOrgId || undefined : organization?.id,
  });

  const handleUploadSubmit = async (payload: UploadAssetPayload) => {
    const uploaded = await uploadAsset(payload);
    setIsUploadOpen(false);
    void refetchSummary();

    if (uploaded.request_ref && uploaded.category === "source_code" && isStaff) {
      const targetOrgId = payload.org_id || uploaded.org_id;
      try {
        await sendMessage({
          channel: `req:${uploaded.request_ref}`,
          request_ref: uploaded.request_ref,
          request_title_snapshot: uploaded.request_title_snapshot || "",
          body: `Source Code Delivered${uploaded.version_label ? ` (${uploaded.version_label})` : ""}\n${uploaded.note ? `${uploaded.note}\n` : ""}Tersedia di menu Asset.`,
          attachments: [
            {
              asset_id: uploaded.id,
              original_name: uploaded.original_name,
              mime_type: uploaded.mime_type,
              size_bytes: uploaded.size_bytes,
              category: uploaded.category,
              version_label: uploaded.version_label || "",
              expires_at: uploaded.expires_at,
              db_purge_at: uploaded.db_purge_at,
            },
          ],
          orgIdOverride: targetOrgId,
        });
      } catch {
        // Asset already uploaded cleanly; chat announcement is best-effort
      }
    }
  };

  const handleExpireNow = async (assetId: string) => {
    const updated = await expireAsset(assetId);
    setPreviewAsset(updated);
    void refetchSummary();
  };

  const activeClientName = isStaff
    ? clientFolders.find((f) => f.org_id === selectedOrgId)?.label
    : organization?.name;

  return (
    <AppShell
      isStaff={isStaff}
      staffOverviewMode={isStaff && !selectedOrgId}
      selectedOrgId={isStaff ? selectedOrgId : organization?.id}
      activeClientName={activeClientName}
    >
      <AssetsDriveView
        isStaff={isStaff}
        assets={assets}
        total={meta?.total ?? assets.length}
        page={page}
        perPage={perPage}
        summary={summary}
        clientFolders={clientFolders}
        projectOptions={projectOptions}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => {
          void refetch();
          void refetchSummary();
        }}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        selectedOrgId={selectedOrgId}
        onSelectOrgId={setSelectedOrgId}
        selectedRequestRef={selectedRequestRef}
        onSelectRequestRef={setSelectedRequestRef}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onPageChange={setPage}
        clientActivityFilter={clientActivityFilter}
        onClientActivityFilterChange={setClientActivityFilter}
        clientSort={clientSort}
        onClientSortChange={setClientSort}
        clientSearchQuery={clientSearchQuery}
        onClientSearchQueryChange={setClientSearchQuery}
        clientPage={clientPage}
        onClientPageChange={setClientPage}
        onOpenUploadModal={(cat) => {
          setUploadCategory(cat);
          setIsUploadOpen(true);
        }}
        onSelectAsset={setPreviewAsset}
        getContentUrl={(assetId) => assetsService.getContentUrl(assetId, isStaff)}
      />

      <UploadDeliverableModal
        isOpen={isUploadOpen}
        isStaff={isStaff}
        initialCategory={uploadCategory}
        defaultOrgId={isStaff ? selectedOrgId : organization?.id || ""}
        defaultRequestRef={selectedRequestRef}
        orgOptions={summary?.org_folders ?? []}
        projectOptions={projectOptions}
        policy={summary?.policy}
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
        onExpireNow={isStaff ? handleExpireNow : undefined}
        isExpiring={isExpiring}
      />
    </AppShell>
  );
}

export function AssetsPage() {
  return (
    <React.Suspense
      fallback={
        <AppShell staffOverviewMode>
          <AssetsPageSkeleton />
        </AppShell>
      }
    >
      <AssetsPageContent />
    </React.Suspense>
  );
}

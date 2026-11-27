# QA Report: Persistent AppShell, Zero-Polling Realtime SSE, Evergreen Recurring Projects, Tall-Rail Chat Collapse & Scalability

## 1. Scope & Implemented Changes
1. **Persistent AppShell, Menu Performance, Prefetching, Lazy Loading & Layout-Matched Skeletons**:
   - Added `PortalShellProvider` and memoized `AppShellFrame` / `React.memo(Sidebar)` in [AppShell.tsx](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/web/src/components/layout/AppShell.tsx) and [providers.tsx](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/web/src/app/providers.tsx) so navigating between portal routes or clicking `"Segarkan data"` (`queryClient.invalidateQueries()`) keeps the Sidebar, SSE streams, and shell static while refreshing page content only.
   - Created `apps/web/src/components/layout/PageSkeletons.tsx` with layout-matched skeletons across all dashboard/portal routes.
   - Added hover/focus prefetching (`onPrefetchNav`, `onPrefetchProject`) in `Sidebar.tsx` + `AppShell.tsx` using `queryClient.prefetchQuery` and `router.prefetch`.
   - Added `placeholderData: keepPreviousData` in `useRequests.ts`, `useAssets.ts`, `useStaffClientOverviews.ts`, and `useStaffClients.ts`; tuned `queryClient.ts` and `useSubscription.ts`; lazy-loaded modals & `FeatureGanttMini` via `next/dynamic`.

2. **Zero Polling & Realtime SSE + Reverse Infinite Scroll & 90-Day / 500-Message Chat Retention**:
   - Removed `refetchInterval` polling from `useWorkspaceChat.ts` and `setInterval` from `useUploadPayment.ts`.
   - Upgraded `/api/v1/workspace/messages` & `/api/v1/staff/workspace/messages` with cursor pagination (`before_id`, `default limit=30`, `meta.has_more`), added migration `00003_add_channel_id_index.sql`, and automatic per-channel pruning (`ChatRetentionDays=90`, `MaxMessagesPerChannel=500`) in `workspace/repository.go` & `workspace/service.go`.
   - Added scroll-anchored reverse infinite loading (`loadOlderMessages`) and the retention notice banner in `useWorkspaceChat.ts` & `WorkspaceView.tsx`.

3. **Workspace Tall-Rail Chat Collapse, Evergreen Recurring Projects & Feature Scalability**:
   - Removed all client/developer `Review` workflow barriers (`Kirim Review`, `Setujui Hasil`, `Revisi`, sidebar review warning badges) and updated `AddRoadmapItem` & client `UpdateRoadmap` on the backend to keep recurring projects active even after previous items reach `done` (locked only when `cancelled`).
   - Added `ClientReadAt` on `RoadmapItem` + `POST /api/v1/requests/:id/roadmap/read` (`MarkRoadmapItemsRead` + `useMarkRoadmapRead`): newly completed features stay prominent at the top (`Baru Selesai` + `Tandai Dibaca`), and once read move into a closed native `<details>` (`Riwayat Fitur Selesai`) with search & incremental reveal (`20` active / `15` archive per click).
   - Updated Sidebar/Dashboard indicators from review alerts to `"{N} Baru"` emerald badges driven by unread completed features.
   - Replaced abrupt chat collapsing with a persistent full-height `.workspace-chat-shell` rail (`3.25rem` when collapsed, `"Tutup Chat"` in thread header, `"Buka Chat"` full-height vertical rail, `@media (prefers-reduced-motion: no-preference)` transitions in `base.css`).

4. **Modal Revert & Universal Image/File Upload Previews**:
   - Reverted `apps/web/src/components/ui/modal.tsx`, `apps/web/src/shared/ui/modal.tsx`, and the `dialog` CSS rules in `apps/web/src/shared/styles/base.css` back to original `HEAD`.
   - Wired `FileUploadPreview` into `Deliver Source Code:`, `Selesaikan:`, chat attachments, `UploadDeliverableModal.tsx`, `InvoiceDetailModal.tsx`, and `CheckoutView.tsx`.

## 2. Modern Web Guidance Patterns Consulted
- `content-first-noise-reduction`: Used native `<details>` disclosure for completed feature history (`Riwayat Fitur Selesai`) and removed blocking/interstitial project review banners.
- `search-hidden-content`: Used `<details>` instead of `display: none` so historical feature titles remain keyboard-accessible and searchable via browser Find-in-Page.
- `motion`: Scoped `.workspace-chat-shell` width & `.workspace-chat-inner` opacity transitions inside `@media (prefers-reduced-motion: no-preference)`.
- Plus earlier `dialog`, `form-fields-automatically-fit-contents`, `ime-safe-enter-submit`, `defer-rendering-heavy-content`, `performance`, `scroll-position-aware-elements`.

## 3. Verification Results
- `cd apps/api && go test ./...`: **PASS** (all packages passed, including `TestEvergreenRecurringRoadmapAndReadState` and `TestWorkspaceMessagesAndTenantIsolation` pagination & pruning)
- `node scripts/check-semantic-css.mjs`: **PASS** (0 violations)
- `node scripts/check-feature-boundaries.mjs`: **PASS** (0 violations)
- `pnpm --filter web typecheck`: **PASS** (0 errors)
- `pnpm --filter web test:run`: **PASS** (all unit tests passed)
- `pnpm --filter web build`: **PASS** (production build succeeded)
- `node scripts/verify-module-removal.mjs backlog`: **PASS**
- `node scripts/verify-module-removal.mjs workspace`: **PASS**

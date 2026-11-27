# QA Report: Portal Performance, Zero-Polling Realtime SSE, Workspace ChatGPT Redesign, Upload Previews, Modal Centering & Client Review Notifications

## 1. Scope & Implemented Changes
1. **Menu Performance, Prefetching, Lazy Loading & Layout-Matched Skeletons**:
   - Created `apps/web/src/components/layout/PageSkeletons.tsx` with layout-matched skeletons (`AppShellSkeleton`, `DashboardPageSkeleton`, `WorkspacePageSkeleton`, `SchedulePageSkeleton`, `AssetsPageSkeleton`, `ClientsPageSkeleton`, `ClientDetailPageSkeleton`, `BillingPageSkeleton`, `TeamPageSkeleton`, `ReleasesPageSkeleton`, `AccountPageSkeleton`, `RequestFormPageSkeleton`).
   - Added/updated Next.js route `loading.tsx` files across `dashboard`, `schedule`, `assets`, `clients`, `clients/[id]`, `workspace`, `billing`, `team`, `account`, `releases`, `releases/[id]`, `requests`, and `requests/new`, all wrapped in `<AppShell>`.
   - Updated `Suspense` fallbacks in route pages and `RequireAuth` (`apps/web/src/app/session/guards.tsx`) to render layout-matched skeletons.
   - Added hover/focus prefetching (`onPrefetchNav`, `onPrefetchProject`) in `Sidebar.tsx` + `AppShell.tsx` using `queryClient.prefetchQuery` and `router.prefetch`.
   - Added `placeholderData: keepPreviousData` in `useRequests.ts`, `useAssets.ts`, `useStaffClientOverviews.ts`, and `useStaffClients.ts`; tuned `queryClient.ts` (`staleTime: 2m`, `gcTime: 10m`) and `useSubscription.ts` (`staleTime: 60s`, `refetchOnWindowFocus: false`).
   - Lazy-loaded `FeatureGanttMini` in `WorkspaceView.tsx` and modal components (`BillingRequiredModal`, `UploadDeliverableModal`, `AssetPreviewModal`, `InvoiceDetailModal`, `InviteMemberModal`) via `next/dynamic`.
   - Added `.cv-auto-item` (`content-visibility: auto; contain-intrinsic-size: auto 72px`) in `apps/web/src/shared/styles/base.css`.

2. **Zero Polling & Realtime SSE Optimization**:
   - Removed `refetchInterval` polling from `apps/web/src/features/workspace/hooks/useWorkspaceChat.ts` and `setInterval` from `apps/web/src/features/billing/hooks/useUploadPayment.ts`.
   - Updated `useWorkspaceChat.ts` to preserve native `EventSource` auto-reconnection on transient errors, update `workspace-messages` and `workspace-threads` in-memory via `queryClient.setQueryData`, and fetch only missed delta messages via `after_id` on reconnect.
   - Added `apps/api/internal/core/events.go` (`EventHub`) and SSE endpoints `/api/v1/events/stream` and `/api/v1/staff/events/stream` (plus Next.js streaming proxies in `apps/web/src/app/api/v1/events/stream/route.ts` and `apps/web/src/app/api/v1/staff/events/stream/route.ts`).
   - Published compact `request.updated` (`backlog/service.go`), `asset.updated` (`core/assets.go`), and `workspace.message` (`workspace/service.go`) events, plus `ListMessagesAfter` (`workspace/repository.go`, `workspace/service.go`, `workspace/handler.go`) with 30s `: ping\n\n` keepalive.
   - Wired global `useRealtimeEvents` (`apps/web/src/shared/hooks/useRealtimeEvents.ts`) inside `AppShell.tsx`.

3. **Workspace Focus on Daftar Fitur & Collapsible Chat Panel (Jakob's Law / ChatGPT Style)**:
   - Fixed perspective alignment (`isOwnMessage`) in `apps/web/src/features/workspace/components/WorkspaceView.tsx` so each user's own messages appear on the right and counterpart messages appear on the left with `Avatar`, role pill (`FDE` / `Klien`), and timestamps.
   - Made **Daftar Fitur** the primary wider pane (`minmax(0, 7fr)`) and made the **Chat** pane (`minmax(0, 5fr)`) collapsible to `0fr` via the desktop header toggle (`Tutup Chat` / `Buka Chat`) with `aria-expanded`, `aria-controls="ws-chat-panel"`, `aria-hidden`, and `inert` synchronization.
   - Added smooth CSS Grid + `opacity` + `translate` + `@starting-style` + separate `transition-behavior: allow-discrete` + `@media (prefers-reduced-motion: reduce)` collapse/expand transitions in `apps/web/src/shared/styles/base.css` (`.workspace-split-grid` & `.workspace-chat-pane`).
   - Added centered `max-w-3xl` reading flow, Jakarta-timezone date separators (`Hari ini`, `Kemarin`, formatted date), scroll-position-aware `"Ke pesan terbaru"` button, and centered ChatGPT-style composer using `.chat-composer-textarea` (`field-sizing: content`) and IME-safe Enter submit.

4. **Modal Revert & Universal Image/File Upload Previews**:
   - Reverted `apps/web/src/components/ui/modal.tsx`, `apps/web/src/shared/ui/modal.tsx`, and the `dialog` CSS rules in `apps/web/src/shared/styles/base.css` back to their original `HEAD` versions as requested.
   - Created `apps/web/src/shared/ui/file-preview.tsx` (`FileUploadPreview`) with automatic `URL.revokeObjectURL` cleanup and wired it into `Deliver Source Code:` (plus optional screenshot proof), `Selesaikan:` proof upload, chat composer pending attachments, `UploadDeliverableModal.tsx`, `InvoiceDetailModal.tsx`, and `CheckoutView.tsx`.

5. **Client Review Notifications (`in_review`)**:
   - Added complete status mappings (`inbox`, `planned`, `active`, `in_review`, `done`, `parked`) and fixed `rounded-full` in `StatusBadge` (`components/ui/badge.tsx` & `shared/ui/badge.tsx`).
   - Updated `Sidebar.tsx` and `AppShell.tsx` to differentiate `in_review` with an amber ring dot (`bg-warning ring-4 ring-warning/25`) + `Review` badge on project items and a client review count badge on the `Dashboard` nav item.
   - Added client `in_review` notification card in `HomePage.tsx` and `Hasil Pengerjaan Siap Direview` action banner in `WorkspaceView.tsx`.

## 2. Modern Web Guidance Patterns Consulted
- `dialog`: Native `<dialog>` top-layer modal, `closedby="any"` + pointer outside check, `overscroll-behavior: contain` on `dialog:modal` and `dialog::backdrop`.
- `form-fields-automatically-fit-contents`: `field-sizing: content` with explicit `width: 100%`, `min-block-size`, `max-block-size`, and JS height fallback.
- `ime-safe-enter-submit`: `e.nativeEvent.isComposing || e.keyCode === 229` guard on `Enter` submit with `Shift+Enter` newline support.
- `defer-rendering-heavy-content`: `content-visibility: auto` paired with `contain-intrinsic-size` via `.cv-auto-item`.
- `performance`: `next/dynamic` code-splitting for heavy secondary components/modals and zero `setInterval` polling.
- `scroll-position-aware-elements`: Scroll-container tracking for floating "Ke pesan terbaru" button.
- `motion`, `animate-element-entry-exit`, `animate-to-intrinsic-sizes`: Smooth desktop CSS Grid (`minmax(0, 7fr) minmax(0, 5fr)` -> `minmax(0, 1fr) 0fr`), `opacity`/`translate`, `@starting-style`, separate `transition-behavior: allow-discrete`, `aria-expanded`/`aria-hidden`/`inert` synchronization, and `@media (prefers-reduced-motion: reduce)` for the collapsible Workspace chat panel.

## 3. Verification Results
- `node scripts/check-semantic-css.mjs`: **PASS** (0 violations)
- `node scripts/check-feature-boundaries.mjs`: **PASS** (0 violations)
- `pnpm --filter web typecheck`: **PASS** (0 errors)
- `pnpm --filter web test:run`: **PASS** (17 test files, 80/80 tests passed)
- `cd apps/api && go test ./...`: **PASS** (all packages passed, including `TestEventHubOrgAndStaffIsolation` and delta `ListMessagesAfter` test)
- `pnpm --filter web build`: **PASS** (Next.js 16.4.6 Turbopack production build succeeded; all 20 static/dynamic routes built)
- `node scripts/verify-module-removal.mjs backlog`: **PASS**
- `node scripts/verify-module-removal.mjs workspace`: **PASS**
- Em dash check across modified UI files: **PASS** (0 em dashes)
- Note: Pre-existing `next-server` (port 3000) and Go `main` (port 8085) processes were already running prior to these edits; restart those services to serve the updated build/binary in live browser sessions.

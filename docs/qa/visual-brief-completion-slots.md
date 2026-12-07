# QA Plan: Visual Brief Metadata, Project Completion Checkmark, and Dynamic Multi-Project Slot Capacity

## 1. Modern Web Guidance Check
- **Guide consulted:** `responsive-table`
- **Checklist:**
  - Semantic `<table>`, `<thead>`, `<tbody>`, `<th scope="col|row">` headers on Gantt tables (`FeatureGanttMini` & `GanttTimeline`)
  - Keyboard-scrollable table container (`tabIndex={0}`, `role="region"`, `aria-labelledby`)
  - Sticky column/row headers on Gantt table for horizontal scroll readability
  - Zero raw palette classes, hex literals, `rgb()/hsl()`, arbitrary dimensions, or inline `style={{}}` attributes (`scripts/check-semantic-css.mjs`)
  - Strict `routes -> features -> shared` import boundaries (`scripts/check-feature-boundaries.mjs`)

## 2. Test Cases

### TC-01: Backend `StaffClientOverview.ActiveSlotLimit`
- `GET /api/v1/staff/billing/overviews` (both full list and paginated) returns `active_slot_limit` sourced from `core_orgs.active_slot_limit`, falling back to `bill_plans.active_slots` when org limit is `<= 0`.
- Verified via Go unit tests in `apps/api/internal/modules/billing/billing_test.go`.

### TC-02: Backend Auto-Complete & Slot-Safe Reopen from Roadmap
- Completing all roadmap items (`UpdateRoadmap` or `UpdateRoadmapItem` by staff) automatically transitions project status to `done` (`DoneAt` set, `StatusHistory` recorded).
- Reopening/unchecking a roadmap item on a `done` project locks `core_orgs` (`LockOrgForUpdate`) and checks `CountActiveRequests < org.ActiveSlotLimit`: if slot is full, transitions to `planned` instead of bypassing `active_slot_limit`.
- Verified via `TestAutoCompleteAndReopenProjectFromRoadmap` and existing `TestCompletedFeatureImmutableAndDoneReopenSlotGuard` / `TestEvergreenRecurringRoadmapAndReadState` in `apps/api/internal/modules/backlog/backlog_test.go`.

### TC-03: Visual Brief Metadata Visibility (Prioritas, Gaya Tampilan, 3 Warna)
- Renders Prioritas (`Rendah`, `Normal`, `Tinggi`, `Mendesak`), Gaya Tampilan (`Normal`, `Clean`, `Modern`, `Maximal`, `Glassmorphic`, `Clay`, `Kustom` + custom note), and 3 Warna (`Dominan`, `Sekunder`, `Aksen` swatches + label/hex) across:
  - Workspace Engineer & Client (`WorkspaceView`)
  - Engineer Clients Detail (`StaffClientDetailView`)
  - Client Dashboard (`HomePage`)
  - Engineer Pending Requests (`StaffPendingRequestsList`)

### TC-04: Project Completion Checkmark (`CheckCircle2`) & `Selesai` Status
- Any project with `status === 'done'` OR `(roadmapTotal > 0 && roadmapDone >= roadmapTotal)` renders green `CheckCircle2` and `Selesai` state across:
  - Engineer Clients Detail (`StaffClientDetailView`)
  - Sidebar (`Sidebar` / `AppShell`)
  - Client Dashboard (`HomePage`)
  - Scheduler (`GanttTimeline`)

### TC-05: Dynamic Cross-Project Daily Slot Capacity (`used/limit`)
- Daily usage counts non-done, non-cancelled features across all non-cancelled client projects matching `start_date <= dayISO <= end_date`.
- Today summary counts features active today OR marked `in_progress` without double counting.
- `FeatureGanttMini` shows live `Slot / hari` header row (updates immediately while dragging/resizing) and `SlotUsageBadge` without blocking scheduling even when `used > limit` (soft amber warning).
- `GanttTimeline` shows `Slot / hari` row and `SlotUsageBadge` in single-client view (and client slot info in all-clients view) computed from non-paginated org requests.
- `StaffClientDetailView` shows `SlotUsageBadge` next to slot limit in Detail Organisasi.

## 3. Execution Log
- `cd apps/api && go test ./internal/modules/backlog/... ./internal/modules/billing/... ./internal/...`: **PASS** (all packages passed, including `TestAutoCompleteAndReopenProjectFromRoadmap`, `TestCompletedFeatureImmutableAndDoneReopenSlotGuard`, `TestEvergreenRecurringRoadmapAndReadState`, `TestStaffClientOverviews_IncludesActiveSlotLimit`, and `TestImports`).
- `node scripts/check-semantic-css.mjs`: **PASS** (0 violations).
- `node scripts/check-feature-boundaries.mjs`: **PASS** (0 violations).
- `cd apps/web && npx tsc --noEmit`: **PASS** (0 errors).
- `cd apps/web && pnpm exec vitest run src/shared/lib/__tests__/projectMeta.test.ts src/shared/lib/__tests__/slotCapacity.test.ts src/features/clients/components/__tests__/StaffClientsView.test.tsx src/features/workspace/components/__tests__/FeatureGanttMini.test.tsx src/features/workspace/components/__tests__/WorkspaceView.test.tsx src/features/requests/components/__tests__/GanttTimeline.test.tsx`: **PASS** (6/6 test files, 27/27 tests passed, including loading→loaded Rules-of-Hooks regression test for `WorkspaceView`).
- `cd apps/web && pnpm build`: **PASS** (Next.js 16.4.6 Turbopack production build & TypeScript check succeeded, 41/41 routes generated).


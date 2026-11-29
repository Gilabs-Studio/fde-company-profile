# QA Report: Passive Developer Activity Logging & Lean Admin CSV Export

## Scope
- **Passive Attribution**: Zero UI changes to existing developer/client workflows. Every staff action (`FEATURE_SHIPPED`, `FEATURE_REOPENED`, `FEATURE_STARTED`, `FEATURE_ADDED`, `REQUEST_ESTIMATE_CONFIRMED`, `REQUEST_ACCEPTED_PLANNED`, `REQUEST_STARTED_ACTIVE`, `REQUEST_SUBMITTED_REVIEW`, `REQUEST_STATUS_CHANGED`, `CONSULTATION_CLARIFICATION_ASKED`, `CONSULTATION_SCHEDULED`, `CONSULTATION_BRIEF_SUBMITTED`, `CHANGE_REQUEST_APPROVED`, `CHANGE_REQUEST_REJECTED`, `APP_TICKET_RESOLVED`, `APP_UPDATE_LOGGED`, `DEPLOY_QUOTE_SUBMITTED`, `DEPLOY_ACTIVATED`, `DEPLOY_REJECTED`) is passively logged to `core_staff_activity_logs` using the authenticated `StaffActor` context.
- **Per-Feature Attribution**: `RoadmapItem` records `completed_by_id` and `completed_by_name` when shipped by a developer, enabling accurate multi-developer attribution within the same project.
- **Period Filtering (`Asia/Jakarta`)**: Supports `this_month`, `last_month`, `this_year`, and `custom` (`from`..`to` inclusive in WIB), plus `actor_id`, `category`, and search `q`.
- **Lean RAM & Bandwidth**:
  - Paginated list endpoint (`GET /api/v1/staff/activity-logs`) truncates `context_preview` / `outcome_preview` to 240 chars in SQL and aggregates per-developer counters via `GROUP BY`.
  - CSV export (`GET /api/v1/staff/activity-logs/export`) streams via forward-only `sql.Rows` cursor directly into `encoding/csv.NewWriter`, flushing every 100 rows (`O(1)` Go RAM), proxied through a streaming Next.js Route Handler (`/api/v1/staff/activity-logs/export`) to `<a href download>`.
- **RBAC**: Restricted to `staff_admin` (`PermStaffTeamManage`); `staff_engineer`, client users, and unauthenticated callers receive `403`/`401`.

## Modern Web Guidance Applied
- `responsive-table`: Scrollable `role="region"` table container with `tabIndex={0}` and `aria-labelledby`, plus `@container` query switching between desktop `table-fixed` layout and stacked mobile cards.
- `single-line-overflow`: `table-fixed` with CSS truncation (`whitespace-nowrap overflow-hidden text-ellipsis`) while preserving full text in DOM and providing expandable inline detail rows on click/keyboard.

## Verification Results (Observed After Final Edit)
| Check | Command | Outcome | Notes |
|---|---|---|---|
| Go Backend Suite | `cd apps/api && DATABASE_URL="postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable" go test ./...` | **PASS** | `core` (4.905s), `backlog` (6.481s), `billing` (1.782s), `maintenance` (0.560s), `workspace` (0.566s), `platform/db` (0.033s), `platform/migrator` (0.121s); includes `TestSanitizeCSVCellAndResolveDateRange`, `TestStaffActivityLogsAndStreamingCSVExport`, `TestMultiDeveloperPassiveFeatureAttribution`. |
| Frontend Typecheck | `pnpm --filter web typecheck` (`tsc --noEmit`) | **PASS** | 0 TypeScript errors. |
| Frontend Unit Tests | `pnpm --filter web test:run` | **PASS** | 30/30 test files, 118/118 tests passing (including 4/4 in `StaffActivityLogsView.test.tsx`). |
| Semantic CSS Scanner | `pnpm check:semantic-css` | **PASS** | 0 semantic token violations. |
| Boundary Scanner | `pnpm check:boundaries` | **PASS** | 0 `routes -> features -> shared` boundary violations. |
| Production Build | `pnpm build` | **PASS** | Next.js 16.4.6 compiled in 4.9s (`30/30` static pages + dynamic routes `/admin/activity-logs`, `/api/v1/staff/activity-logs/export`) + Go binary `apps/api/bin/server` built. |
| Module Removal (`backlog`) | `node scripts/verify-module-removal.mjs backlog` | **PASS** | Clean removal verified (`go test`, `tsc`, `vitest`, `next build` all passed). |
| Module Removal (`maintenance`) | `node scripts/verify-module-removal.mjs maintenance` | **PASS** | Clean removal verified (`go test`, `tsc`, `vitest`, `next build` all passed). |

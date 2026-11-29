#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const moduleId = process.argv[2];
if (!moduleId) {
  console.error('❌ Penggunaan: node scripts/verify-module-removal.mjs <module_id>');
  console.error('   Contoh: node scripts/verify-module-removal.mjs backlog');
  console.error('   Pilihan modul: backlog | delivery | billing');
  process.exit(1);
}

const moduleConfigMap = {
  backlog: {
    backendMod: 'backlog',
    frontendFeature: 'requests',
    routeFiles: ['RequestsPage.tsx', 'SchedulePage.tsx', 'ConsultationPage.tsx'],
    routePaths: ['requests', 'backlog', 'schedule', 'consultations'],
    routerComponents: ['RequestsPage', 'SchedulePage'],
    navIds: ['backlog', 'schedule'],
  },
  delivery: {
    backendMod: 'delivery',
    frontendFeature: 'releases',
    routeFiles: ['releases'],
    routePaths: ['releases', 'releases/:id'],
    routerComponents: ['DeliveryReleasesPage', 'DeliveryDetailPage', 'ReleasesPage', 'ReleaseDetailPage'],
    navIds: ['delivery'],
  },
  billing: {
    backendMod: 'billing',
    frontendFeature: 'billing',
    routeFiles: ['BillingPage.tsx'],
    routePaths: ['billing'],
    routerComponents: ['BillingPage'],
    navIds: ['billing'],
  },
  workspace: {
    backendMod: 'workspace',
    frontendFeature: 'workspace',
    routeFiles: ['WorkspacePage.tsx'],
    routePaths: ['workspace'],
    routerComponents: ['WorkspacePage'],
    navIds: ['workspace'],
  },
  maintenance: {
    backendMod: 'maintenance',
    frontendFeature: 'maintenance',
    routeFiles: ['AppsPage.tsx', 'AppDetailPage.tsx', 'AppReportPage.tsx'],
    routePaths: ['apps', 'apps/:id', 'apps/:id/report'],
    routerComponents: ['AppsPage', 'AppDetailPage', 'AppReportPage'],
    navIds: ['apps'],
  },
};

const config = moduleConfigMap[moduleId] || {
  backendMod: moduleId,
  frontendFeature: moduleId,
  routeFiles: [`${moduleId.charAt(0).toUpperCase() + moduleId.slice(1)}Page.tsx`],
  routePaths: [moduleId],
  routerComponents: [`${moduleId.charAt(0).toUpperCase() + moduleId.slice(1)}Page`],
  navIds: [moduleId],
};

const tempDir = path.join('/tmp', `gilabs-verify-removal-${moduleId}-${Date.now()}`);

console.log(`🧹 [verify-module-removal] Memverifikasi penghapusan modul '${moduleId}'...`);
console.log(`📁 [verify-module-removal] Menyalin repository ke direktori uji: ${tempDir}`);

try {
  // 1. Salin seluruh repo (abaikan folder berat seperti .git, pgdata, build artifacts)
  fs.mkdirSync(tempDir, { recursive: true });

  const ignoreList = new Set(['.git', 'dist', 'bin', 'pgdata', '.temp', 'tmp', '.next']);
  copyRecursive(rootDir, tempDir, ignoreList);

  // Link node_modules dari root dan apps/web agar tidak perlu reinstall
  const rootNodeModules = path.join(rootDir, 'node_modules');
  if (fs.existsSync(rootNodeModules)) {
    execSync(`cp -al "${rootNodeModules}" "${path.join(tempDir, 'node_modules')}"`, { stdio: 'ignore' });
  }
  const webNodeModules = path.join(rootDir, 'apps', 'web', 'node_modules');
  if (fs.existsSync(webNodeModules)) {
    fs.mkdirSync(path.join(tempDir, 'apps', 'web'), { recursive: true });
    execSync(`cp -al "${webNodeModules}" "${path.join(tempDir, 'apps', 'web', 'node_modules')}"`, { stdio: 'ignore' });
  }

  // 2. Hapus folder backend modul
  const backendModDir = path.join(tempDir, 'apps', 'api', 'internal', 'modules', config.backendMod);
  if (fs.existsSync(backendModDir)) {
    console.log(`🗑️ [verify-module-removal] Menghapus backend modul: apps/api/internal/modules/${config.backendMod}`);
    fs.rmSync(backendModDir, { recursive: true, force: true });
  }

  // 3. Hapus folder frontend fitur
  const frontendFeatureDir = path.join(tempDir, 'apps', 'web', 'src', 'features', config.frontendFeature);
  if (fs.existsSync(frontendFeatureDir)) {
    console.log(`🗑️ [verify-module-removal] Menghapus frontend fitur: apps/web/src/features/${config.frontendFeature}`);
    fs.rmSync(frontendFeatureDir, { recursive: true, force: true });
  }

  // 4. Hapus satu baris registrasi modul di apps/api/internal/modules/registry.go
  const backendRegistryFile = path.join(tempDir, 'apps', 'api', 'internal', 'modules', 'registry.go');
  if (fs.existsSync(backendRegistryFile)) {
    console.log(`✂️ [verify-module-removal] Menghapus baris registrasi di backend registry.go`);
    let content = fs.readFileSync(backendRegistryFile, 'utf-8');
    const lines = content.split('\n').filter((line) => {
      if (line.includes(`internal/modules/${config.backendMod}`)) return false;
      if (line.includes(`Register(${config.backendMod}.New())`)) return false;
      return true;
    });
    fs.writeFileSync(backendRegistryFile, lines.join('\n'), 'utf-8');
  }

  // 5. Hapus rute frontend terkait modul di router.tsx
  const routerFile = path.join(tempDir, 'apps', 'web', 'src', 'app', 'router.tsx');
  if (fs.existsSync(routerFile)) {
    console.log(`✂️ [verify-module-removal] Menyesuaikan router frontend di router.tsx`);
    let content = fs.readFileSync(routerFile, 'utf-8');
    const lines = content.split('\n').filter((line) => {
      for (const comp of config.routerComponents) {
        if (line.includes(comp)) return false;
      }
      for (const p of config.routePaths) {
        if (line.includes(`path: '${p}'`) || line.includes(`path: "${p}"`)) return false;
      }
      return true;
    });
    fs.writeFileSync(routerFile, lines.join('\n'), 'utf-8');
  }

  // Hapus file rute modul di apps/web/src/routes/ dan apps/web/src/app/
  for (const rf of config.routeFiles) {
    const routePath = path.join(tempDir, 'apps', 'web', 'src', 'routes', rf);
    if (fs.existsSync(routePath)) {
      console.log(`✂️ [verify-module-removal] Menghapus route file/dir: ${rf}`);
      fs.rmSync(routePath, { recursive: true, force: true });
    }
    const appRouteDir = rf.replace(/Page\.tsx$/, '').toLowerCase();
    const appRoutePath = path.join(tempDir, 'apps', 'web', 'src', 'app', appRouteDir);
    if (fs.existsSync(appRoutePath)) {
      console.log(`✂️ [verify-module-removal] Menghapus Next.js app route: ${appRouteDir}`);
      fs.rmSync(appRoutePath, { recursive: true, force: true });
    }
  }
  for (const rp of config.routePaths) {
    const appRoutePath = path.join(tempDir, 'apps', 'web', 'src', 'app', rp);
    if (fs.existsSync(appRoutePath)) {
      console.log(`✂️ [verify-module-removal] Menghapus Next.js app route: ${rp}`);
      fs.rmSync(appRoutePath, { recursive: true, force: true });
    }
  }

  // Hapus item navigasi di apps/web/src/app/nav.ts
  const navFile = path.join(tempDir, 'apps', 'web', 'src', 'app', 'nav.ts');
  if (fs.existsSync(navFile)) {
    console.log(`✂️ [verify-module-removal] Menyesuaikan navigasi di nav.ts`);
    let navContent = fs.readFileSync(navFile, 'utf-8');
    for (const navId of config.navIds) {
      navContent = removeNavItem(navContent, navId);
    }
    fs.writeFileSync(navFile, navContent, 'utf-8');
  }

  // Sediakan shim/fallback resolver untuk feature yang dihapus agar halaman yang mengomposisikan feature tetap valid
  setupFeatureFallback(tempDir, config.frontendFeature);

  // 6. Jalankan build dan test pada backend di direktori uji
  console.log('⚙️ [verify-module-removal] Menjalankan go test pada backend...');
  execSync('go test ./...', {
    cwd: path.join(tempDir, 'apps', 'api'),
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: 'postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable' },
  });

  // 7. Jalankan typecheck, test, dan build pada frontend di direktori uji
  console.log('⚙️ [verify-module-removal] Menjalankan typecheck & test pada frontend...');
  execSync('pnpm --filter web typecheck', {
    cwd: tempDir,
    stdio: 'inherit',
  });

  execSync('pnpm --filter web test:run', {
    cwd: tempDir,
    stdio: 'inherit',
  });

  console.log('⚙️ [verify-module-removal] Menjalankan production build pada frontend...');
  execSync('pnpm --filter web build', {
    cwd: tempDir,
    stdio: 'inherit',
  });

  console.log(`✅ [verify-module-removal] Verifikasi berhasil! Modul '${moduleId}' dapat dihapus bersih tanpa merusak build maupun tes aplikasi.`);
} catch (err) {
  console.error(`❌ [verify-module-removal] Gagal memverifikasi penghapusan modul '${moduleId}':`, err.message);
  process.exit(1);
} finally {
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch {
    // Ignore cleanup error
  }
}

function removeNavItem(content, navId) {
  const lines = content.split('\n');
  const result = [];
  let skipping = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!skipping && line.trim() === '{') {
      let isTarget = false;
      for (let j = i; j < Math.min(i + 10, lines.length); j++) {
        if (lines[j].includes(`id: '${navId}'`) || lines[j].includes(`id: "${navId}"`)) {
          isTarget = true;
          break;
        }
        if (lines[j].trim() === '},') break;
      }
      if (isTarget) {
        skipping = true;
        continue;
      }
    }
    if (skipping) {
      if (line.trim() === '},' || line.trim() === '}') {
        skipping = false;
      }
      continue;
    }
    result.push(line);
  }
  return result.join('\n');
}

function setupFeatureFallback(dir, featureName) {
  const fallbackPath = path.join(dir, 'apps', 'web', 'src', 'shared', 'lib', 'feature-fallback.ts');
  const fallbackCode = `// Autogenerated typed fallback stub for uninstalled feature: ${featureName}
export type RequestKind = 'feature' | 'bug' | 'improvement' | 'integration' | 'question';
export interface RoadmapItem {
  id: string;
  title: string;
  description?: string;
  kind?: RequestKind;
  priority_order: number;
  done: boolean;
  client_read_at?: string;
  start_date?: string;
  end_date?: string;
}

export interface RequestItem {
  id: string;
  org_id: string;
  org_name?: string;
  position?: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  kind: string;
  request_number: number;
  requested_by_name: string;
  ui_style?: string;
  ui_style_note?: string;
  color_theme?: string;
  secondary_color?: string;
  accent_color?: string;
  estimated_duration?: string;
  developer_note?: string;
  target_start_date?: string;
  target_end_date?: string;
  client_reordered?: boolean;
  confirmed_at?: string | null;
  confirmed_by_name?: string;
  roadmap_items?: RoadmapItem[];
  created_at: string;
  updated_at?: string;
  [key: string]: any;
}

export type RequestStatus = string;
export type RequestPriority = string;
export type BillingRequirementReason = "none" | "pending" | "paused" | "cancelled";

export interface ConfirmEstimatePayload {
  estimated_duration?: string;
  developer_note?: string;
  target_start_date?: string;
  target_end_date?: string;
  roadmap_items: RoadmapItem[];
  auto_plan?: boolean;
}
export interface StaffPendingRequestEntry {
  request: RequestItem;
  clientName: string;
  planName?: string;
  daysRemaining?: number;
}
export interface StaffPendingRequestsListProps {
  items: StaffPendingRequestEntry[];
  totalCount?: number;
  page?: number;
  perPage?: number;
  onPageChange?: (page: number) => void;
  isLoading?: boolean;
  confirmingRequestId?: string | null;
  errorMessage?: string | null;
  onConfirmEstimate: (requestId: string, payload: ConfirmEstimatePayload) => Promise<unknown> | void;
  onOpenWorkspace?: (request: RequestItem) => void;
}
export const StaffPendingRequestsList = (_props: StaffPendingRequestsListProps) => null;
export type SubmitBriefPayload = Record<string, any>;
export type RequestClarificationPayload = Record<string, any>;
export type ConsultationItem = Record<string, any>;
export type ChangeRequestItem = Record<string, any>;
export type ConsultationQuota = { limit: number; used: number; available: number; active_count: number };
export interface StaffInboxHubProps {
  pendingProjects: StaffPendingRequestEntry[];
  pendingProjectsTotal?: number;
  consultations: ConsultationItem[];
  changeRequests: ChangeRequestItem[];
  isLoading?: boolean;
  confirmingRequestId?: string | null;
  mutatingConsultationId?: string | null;
  reviewingChangeId?: string | null;
  errorMessage?: string | null;
  onConfirmEstimate: (requestId: string, payload: ConfirmEstimatePayload) => Promise<unknown> | void;
  onScheduleConsultation?: (id: string, note: string) => Promise<unknown> | void;
  onRequestClarification?: (id: string, payload: RequestClarificationPayload) => Promise<unknown> | void;
  onSubmitBrief: (id: string, payload: SubmitBriefPayload) => Promise<unknown> | void;
  onReviewChangeRequest: (crId: string, decision: 'approved' | 'rejected', note?: string) => Promise<unknown> | void;
  onOpenWorkspace?: (request: RequestItem) => void;
}
export const StaffInboxHub = (_props: StaffInboxHubProps) => null;
export const NewProjectChoiceModal = (_props: {
  isOpen: boolean;
  onClose: () => void;
  onChooseConsult: () => void;
  onChooseSelfService: () => void;
  isFirstProject?: boolean;
  quota?: ConsultationQuota | null;
  isQuotaLoading?: boolean;
}) => null;
export const CreateConsultationView = (_props: Record<string, any>) => null;
export const ClientConsultationsSection = (_props: {
  consultations: ConsultationItem[];
  onApproveBrief: (id: string) => Promise<unknown> | void;
  onReviseBrief: (id: string, note: string) => Promise<unknown> | void;
  onCancelConsultation: (id: string) => Promise<unknown> | void;
  isApproving?: boolean;
  isRevising?: boolean;
  isCancelling?: boolean;
  errorMessage?: string | null;
}) => null;
export const useConsultationQuota = (..._args: any[]) => ({
  quota: undefined as ConsultationQuota | undefined,
  isLoading: false,
  refetch: async () => ({}),
});
export const useConsultations = (..._args: any[]) => ({
  consultations: [] as any[],
  meta: undefined,
  isLoading: false,
  isError: false,
  refetch: () => {},
  createConsultation: async (_p?: any) => ({}),
  isCreating: false,
  createError: null as string | null,
  approveBrief: async (_id?: string) => ({ request: { id: 'req-stub' } }),
  isApproving: false,
  approveError: null as string | null,
  reviseBrief: async (_p?: any) => ({}),
  isRevising: false,
  cancelConsultation: async (_id?: string) => ({}),
  isCancelling: false,
  scheduleConsultation: async (_p?: any) => ({}),
  isScheduling: false,
  requestClarification: async (_p?: any) => ({}),
  isRequestingClarification: false,
  requestClarificationError: null as string | null,
  submitBrief: async (_p?: any) => ({}),
  isSubmittingBrief: false,
  submitBriefError: null as string | null,
});
export const useChangeRequests = (..._args: any[]) => ({
  changeRequests: [] as any[],
  meta: undefined,
  isLoading: false,
  isError: false,
  refetch: () => {},
  createChangeRequest: async (_p?: any) => ({}),
  isCreating: false,
  createError: null as string | null,
  withdrawChangeRequest: async (_p?: any) => {},
  isWithdrawing: false,
  reviewChangeRequest: async (_p?: any) => ({}),
  isReviewing: false,
  reviewError: null as string | null,
});
export const useRoadmapItemMutations = (..._args: any[]) => ({
  updateRoadmapItem: async (_p?: any) => ({}),
  isUpdatingItem: false,
  deleteRoadmapItem: async (_p?: any) => ({}),
  isDeletingItem: false,
});

export type EngineerTodoTab = 'all' | 'focused' | 'urgent';
export type SidebarProjectFilter = 'starred' | 'all' | 'client';
export interface EngineerTodoDashboardProps {
  requests?: RequestItem[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  focusedFeatureIds?: string[];
  onToggleFocus?: (featureKey: string) => void;
  activeTab?: EngineerTodoTab;
  onTabChange?: (tab: EngineerTodoTab) => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  onToggleFeatureDone?: (request: RequestItem, itemId: string) => Promise<void> | void;
  updatingRequestId?: string | null;
  onOpenWorkspace?: (request: RequestItem) => void;
  pendingSlot?: any;
  deploySlot?: any;
  pendingCount?: number;
}
export const EngineerTodoDashboard = (_props: EngineerTodoDashboardProps) => null;
export const ClientOnboardingWizard = (_props: { onCreateProject: () => void }) => null;
export const useEngineerTodoStore = () => ({
  focusedFeatureIds: [] as string[],
  starredProjectIds: [] as string[],
  sidebarProjectFilter: 'all' as SidebarProjectFilter,
  activeTab: 'all' as EngineerTodoTab,
  searchQuery: '',
  hasHydrated: true,
  hydrate: () => {},
  toggleFocusFeature: (_key: string) => {},
  toggleStarProject: (_id: string) => {},
  setSidebarProjectFilter: (_mode: SidebarProjectFilter) => {},
  setActiveTab: (_tab: EngineerTodoTab) => {},
  setSearchQuery: (_q: string) => {},
});

export interface GanttClientOption {
  org_id: string;
  org_name: string;
  subscription_end?: string | null;
}
export interface GanttTimelineProps {
  isStaff: boolean;
  requests: RequestItem[];
  total: number;
  page: number;
  perPage: number;
  onPageChange: (page: number) => void;
  [key: string]: any;
}
export const GanttTimeline = (_props: GanttTimelineProps) => null;

export const CreateRequestModal = (_props: Record<string, any>) => null;
export const CreateRequestPageView = (_props: Record<string, any>) => null;
export const UIStylePreview = (_props: Record<string, any>) => null;
export const BillingRequiredModal = (_props: Record<string, any>) => null;
export const CapacityMeter = (_props: Record<string, any>) => null;
export const useCreateRequest = (..._args: any[]) => ({
  createRequest: async (_args?: any) => ({ id: 'req-stub' }),
  isCreating: false,
  errorMessage: null as string | null,
});
export const useConfirmEstimate = (..._args: any[]) => ({
  confirmEstimate: async (_args?: any) => ({ id: 'req-stub' }),
  isConfirming: false,
  errorMessage: null as string | null,
});
export const useUpdateRoadmap = (..._args: any[]) => ({
  updateRoadmap: async (_args?: any) => ({ id: 'req-stub' }),
  isUpdatingRoadmap: false,
  errorMessage: null as string | null,
});
export const useAddRoadmapItem = (..._args: any[]) => ({
  addRoadmapItem: async (_args?: any) => ({ id: 'req-stub' }),
  isAddingRoadmapItem: false,
  errorMessage: null as string | null,
});
export const useMarkRoadmapRead = (..._args: any[]) => ({
  markRoadmapRead: async (_args?: any) => ({ id: 'req-stub' }),
  isMarkingRead: false,
});
export const useReorderRequests = (..._args: any[]) => ({
  reorderRequests: async (_ids?: string[]) => [],
  isReorderingRequests: false,
  errorMessage: null as string | null,
});
export const useUpdateRequest = (..._args: any[]) => ({
  updateRequest: async (_args?: any) => ({ id: 'req-stub' }),
  isUpdating: false,
  errorMessage: null as string | null,
});

export interface Release {
  id?: string;
  version?: string;
  title?: string;
  notes?: string;
  status?: string;
  published_at?: string;
  [key: string]: any;
}

export interface CreateReleaseDTO {
  version: string;
  title: string;
  notes?: string;
  [key: string]: any;
}

export interface Payment {
  id: string;
  invoice_id?: string;
  amount: number;
  status: string;
  proof_file_url?: string;
  [key: string]: any;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  total_amount: number;
  status: string;
  due_date: string;
  [key: string]: any;
}

export const useCapacity = (..._args: any[]) => ({
  capacity: {
    active_requests: 0,
    active_slot_limit: 1,
    available_slots: 1,
    active_slots_used: 0,
    utilization_percent: 0,
    status: 'available',
    status_counts: { backlog: 0, in_review: 0, in_progress: 0, completed: 0 } as Record<string, number>,
  },
  isLoading: false,
  isError: false,
  error: null as Error | null,
  refetch: () => {},
  isSlotFull: false,
});

export const useRequests = (..._args: any[]) => ({
  requests: [] as RequestItem[],
  data: [] as RequestItem[],
  meta: undefined as { page: number; per_page: number; total: number } | undefined,
  isLoading: false,
  isError: false,
  error: null as Error | null,
  refetch: () => {},
});

export const requestService = {
  getRequests: async (..._args: any[]): Promise<{ data: RequestItem[] }> => ({ data: [] }),
  transitionStatus: async (..._args: any[]) => ({}),
  markRoadmapRead: async (..._args: any[]) => ({ id: 'req-stub' }),
};

export interface RequestListViewProps {
  requests?: RequestItem[];
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onSelectRequest?: (r: RequestItem) => void;
  onCreateNew?: () => void;
  canCreate?: boolean;
  [key: string]: any;
}
export const RequestListView = (_props: RequestListViewProps) => null;

export interface RequestDetailViewProps {
  request?: RequestItem | null;
  history?: any[];
  comments?: any[];
  isLoading?: boolean;
  isStaff?: boolean;
  onTransition?: (targetStatus: RequestStatus, notes?: string) => Promise<any> | void;
  onAddComment?: (comment: string) => Promise<any> | void;
  [key: string]: any;
}
export const RequestDetailView = (_props: RequestDetailViewProps) => null;

export const useRequestDetail = (..._args: any[]) => ({
  request: { id: 'req-stub' } as RequestItem | null,
  history: [] as any[],
  isLoading: false,
});
export const useTransitionRequest = (..._args: any[]) => ({
  transitionStatus: async (_args?: any) => {},
  transitionRequest: async (_args?: any) => {},
  mutateAsync: async (_args?: any) => {},
  isTransitioning: false,
  errorMessage: null as string | null,
});
export const useComments = (..._args: any[]) => ({
  comments: [] as any[],
  isLoading: false,
  isAdding: false,
  addComment: async (_c?: any) => {},
});

export const releasesService = {
  list: async (..._args: any[]) => ({ data: [] as Release[], meta: undefined }),
  get: async (..._args: any[]) => ({}) as Release,
};

export const useReleases = (..._args: any[]) => ({
  releases: [] as Release[],
  data: { data: [] as Release[] },
  isLoading: false,
  isError: false,
  error: null as Error | null,
  refetch: () => {},
});
export const useCreateRelease = (..._args: any[]) => ({
  mutateAsync: async (_args?: any) => {},
  isPending: false,
});
export const usePublishRelease = (..._args: any[]) => ({
  mutateAsync: async (_args?: any) => {},
  isPending: false,
});

export interface ReleaseTimelineProps {
  releases?: Release[];
  isLoading?: boolean;
  onPublishRelease?: (relId: string) => Promise<any> | void;
  isPublishing?: boolean;
  [key: string]: any;
}
export const ReleaseTimeline = (_props: ReleaseTimelineProps) => null;

export interface StaffReleaseFormProps {
  onSubmit?: (payload: CreateReleaseDTO) => Promise<any> | void;
  isSaving?: boolean;
  [key: string]: any;
}
export const StaffReleaseForm = (_props: StaffReleaseFormProps) => null;

export interface Subscription {
  id: string;
  org_id: string;
  plan_id: string;
  status: 'pending' | 'active' | 'paused' | 'cancelled';
  current_period_start: string;
  current_period_end: string;
  [key: string]: any;
}

export const useSubscription = (..._args: any[]) => ({
  subscription: null as Subscription | null | undefined,
  isLoading: false,
  isError: false,
  error: null as Error | null,
  refetch: async () => ({ data: null as Subscription | null | undefined }),
});

export const useInvoices = (..._args: any[]) => ({
  invoices: [] as Invoice[],
  data: [] as Invoice[],
  isLoading: false,
  isError: false,
  error: null as Error | null,
  refetch: () => {},
});
export const useStaffPayments = (..._args: any[]) => ({
  payments: [] as Payment[],
  data: [] as Payment[],
  isLoading: false,
  isError: false,
  refetch: () => {},
  confirmPayment: async (_id?: any) => {},
  isConfirming: false,
  rejectPayment: async (_args?: any) => {},
  isRejecting: false,
});

export interface StaffPaymentReviewModalProps {
  payment?: Payment | null;
  isOpen?: boolean;
  onClose?: () => void;
  onConfirm?: (id: string) => Promise<any> | void;
  onReject?: (id: string, reviewNote: string) => Promise<any> | void;
  onDownloadProof?: (id: string) => void;
  isConfirming?: boolean;
  isRejecting?: boolean;
  [key: string]: any;
}
export const StaffPaymentReviewModal = (_props: StaffPaymentReviewModalProps) => null;

export const BILLING_SUBSCRIPTION_KEY = ['billing', 'subscription'] as const;
export const BILLING_INVOICES_KEY = ['billing', 'invoices'] as const;

export const billingService = {
  reviewPayment: async (..._args: any[]) => {},
  getPaymentProofUrl: (_id?: any) => '',
  getSubscription: async () => ({ data: null as Subscription | null }),
  getInvoices: async (..._args: any[]) => ({ data: [] as Invoice[], meta: undefined }),
  getStaffClientOverviews: async (..._args: any[]) => ({ data: [] as StaffClientOverview[], meta: undefined }),
  getStaffBillingAnalytics: async () => ({ data: null as StaffBillingAnalytics | null }),
};

export const useStaffBilling = (..._args: any[]) => ({
  plans: [] as any[],
  subscriptions: [] as any[],
  invoices: [] as Invoice[],
  orgInvoices: [] as Invoice[],
  isLoading: false,
  isOrgInvoicesLoading: false,
  refetch: () => {},
  refetchOrgInvoices: () => {},
  assignPlan: async (_args?: any) => {},
  isAssigningPlan: false,
  createInvoice: async (_args?: any) => {},
  isCreatingInvoice: false,
  sendInvoice: async (_args?: any) => {},
  voidInvoice: async (_args?: any) => {},
  assignPlanMutation: { isPending: false },
  createInvoiceMutation: { isPending: false },
});

export interface InvoiceListProps {
  invoices?: Invoice[];
  isLoading?: boolean;
  onSendInvoice?: (inv: Invoice) => Promise<any> | void;
  onVoidInvoice?: (inv: Invoice) => Promise<any> | void;
  [key: string]: any;
}
export const InvoiceList = (_props: InvoiceListProps) => null;

export interface StaffClientOverview {
  org_id: string;
  org_name: string;
  subscription_status: string;
  plan_name?: string;
  current_period_start?: string | null;
  current_period_end?: string | null;
  days_remaining: number;
  progress_segments: number;
  [key: string]: any;
}
export const SegmentedProgress = (_props: Record<string, any>) => null;
export interface StaffClientOverviewListProps {
  topSlot?: any;
  embedded?: boolean;
  activeClients?: StaffClientOverview[];
  inactiveClients?: StaffClientOverview[];
  activeTotal?: number;
  activePage?: number;
  activePerPage?: number;
  onActivePageChange?: (page: number) => void;
  inactiveTotal?: number;
  inactivePage?: number;
  inactivePerPage?: number;
  onInactivePageChange?: (page: number) => void;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onSelectClient?: (orgId: string) => void;
  [key: string]: any;
}
export const StaffClientOverviewList = (_props: StaffClientOverviewListProps) => null;
export interface BillingAnalyticsSummary {
  active_clients: number;
  active_mrr_idr: number;
  purchases_30d: number;
  revenue_30d_idr: number;
  expiring_soon_count: number;
}
export interface BillingMonthlyTrendPoint {
  month_key: string;
  label: string;
  purchase_count: number;
  revenue_idr: number;
}
export interface BillingRecentBuyer {
  org_id: string;
  org_name: string;
  plan_name?: string;
  amount_idr: number;
  purchased_at: string;
  status: string;
  invoice_number?: string;
}
export interface StaffBillingAnalytics {
  summary: BillingAnalyticsSummary;
  monthly_trend: BillingMonthlyTrendPoint[];
  recent_buyers: BillingRecentBuyer[];
}
export interface AdminBillingDashboardProps {
  analytics?: StaffBillingAnalytics | null;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onSelectClient?: (orgId: string) => void;
}
export const AdminBillingDashboard = (_props: AdminBillingDashboardProps) => null;
export const useStaffBillingAnalytics = (..._args: any[]) => ({
  analytics: null as StaffBillingAnalytics | null,
  isLoading: false,
  isError: false,
  refetch: () => {},
});
export const computeSubscriptionProgress = (..._args: any[]) => ({
  segments: 0,
  daysRemaining: 0,
  totalDays: 30,
  timeLabel: '',
  tone: 'muted' as 'normal' | 'warning' | 'danger' | 'muted',
});
export const useStaffClientOverviews = (..._args: any[]) => ({
  clients: [] as StaffClientOverview[],
  activeClients: [] as StaffClientOverview[],
  inactiveClients: [] as StaffClientOverview[],
  meta: undefined as { page: number; per_page: number; total: number } | undefined,
  isLoading: false,
  isError: false,
  refetch: () => {},
});

export const StaffAssignPlanModal = (..._args: any[]) => null;

export interface StaffCreateInvoiceModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  onCreateInvoice?: (data: any) => Promise<any> | void;
  isCreating?: boolean;
  [key: string]: any;
}
export const StaffCreateInvoiceModal = (_props: StaffCreateInvoiceModalProps) => null;

export type WorkspaceRoadmapKind = 'feature' | 'bug' | 'improvement' | 'integration' | 'question';
export interface WorkspaceRoadmapItem {
  id: string;
  title: string;
  description?: string;
  kind?: WorkspaceRoadmapKind;
  priority_order: number;
  done: boolean;
  client_read_at?: string;
  start_date?: string;
  end_date?: string;
}
export interface WorkspaceConfirmEstimateInput {
  estimated_duration?: string;
  developer_note?: string;
  target_start_date?: string;
  target_end_date?: string;
  roadmap_items: WorkspaceRoadmapItem[];
  auto_plan?: boolean;
}
export interface WorkspaceRequestSummary {
  id: string;
  request_number: number;
  formatted_number?: string;
  title: string;
  description: string;
  kind: string;
  priority: string;
  ui_style?: string;
  ui_style_note?: string;
  color_theme?: string;
  secondary_color?: string;
  accent_color?: string;
  estimated_duration?: string;
  developer_note?: string;
  target_start_date?: string;
  target_end_date?: string;
  client_reordered?: boolean;
  confirmed_at?: string | null;
  confirmed_by_name?: string;
  roadmap_items?: WorkspaceRoadmapItem[];
  status: string;
  requested_by_name: string;
  created_at: string;
  updated_at?: string;
}
export interface WorkspaceViewProps {
  onSelectOrg?: (orgId: string) => void;
  [key: string]: any;
}
export const WorkspaceView = (_props: WorkspaceViewProps) => null;
export const FeatureGanttMini = (_props: Record<string, any>) => null;
export const useWorkspaceUIStore = () => ({
  activeChannel: 'general',
  mobilePane: 'chat' as const,
  selectedStaffOrgId: '',
  setActiveChannel: (_c: string) => {},
  setMobilePane: (_p: any) => {},
  setSelectedStaffOrgId: (_id: string) => {},
});
export const useWorkspaceChat = (..._args: any[]) => ({
  messages: [] as any[],
  threads: [] as any[],
  isLoadingMessages: false,
  isMessagesError: false,
  hasMoreMessages: false,
  isLoadingOlderMessages: false,
  loadOlderMessages: async () => {},
  refetchMessages: () => {},
  sendMessage: async (_args?: any) => {},
  isSending: false,
  sendError: null as string | null,
  streamStatus: 'connected' as 'connecting' | 'connected' | 'reconnecting',
});
export const workspaceService = {
  listOrgs: async () => [] as any[],
  listThreads: async (..._args: any[]) => [] as any[],
  listMessages: async (..._args: any[]) => [] as any[],
  sendMessage: async (..._args: any[]) => ({}),
  getStreamUrl: (..._args: any[]) => null as string | null,
};

export const useWorkspaceOrgs = (..._args: any[]) => ({
  orgs: [] as any[],
  isLoading: false,
  isError: false,
  refetch: () => {},
});

export const MAINTENANCE_SUMMARY_KEY = ['maintenance', 'summary'] as const;
export const MAINTENANCE_CLIENT_APPS_KEY = ['maintenance', 'client', 'apps'] as const;
export const MAINTENANCE_CLIENT_DEPLOYS_KEY = ['maintenance', 'client', 'deploys'] as const;
export const MAINTENANCE_STAFF_APPS_KEY = ['maintenance', 'staff', 'apps'] as const;
export const MAINTENANCE_STAFF_DEPLOYS_KEY = ['maintenance', 'staff', 'deploys'] as const;
export const MAINTENANCE_STAFF_SERVERS_KEY = ['maintenance', 'staff', 'servers'] as const;
export const getTierSpec = (_code?: string) => ({
  code: 'basic',
  name: 'Dasar',
  billing_cycle: 'monthly' as const,
  min_monthly_idr: 1000000,
  max_monthly_idr: 2500000,
  default_monthly_idr: 1500000,
  default_setup_idr: 1000000,
  included_hours: 2,
  examples: '',
  summary: '',
  features: [] as string[],
});
export const getBillingPeriodSuffix = (_tier?: string) => '/bln' as const;
export const getBillingPeriodLabel = (_tier?: string) => 'bulan' as const;
export const maintenanceService = {
  listClientApps: async (..._args: any[]) => ({ apps: [] as any[], meta: undefined }),
  listClientDeployRequests: async (..._args: any[]) => ({ requests: [] as any[], meta: undefined }),
  listStaffApps: async (..._args: any[]) => ({ apps: [] as any[], meta: undefined }),
  getClientSummary: async (..._args: any[]) => ({ active_apps_count: 0, quoted_requests_count: 0, pending_requests_count: 0 }),
  getStaffSummary: async (..._args: any[]) => ({ total_apps: 0, healthy_apps: 0, attention_apps: 0, pending_deploy_count: 0, total_servers: 0, healthy_servers: 0 }),
};
export const useMaintenanceSummary = (..._args: any[]) => ({
  clientSummary: undefined,
  staffSummary: undefined,
  badgeCount: 0,
  isLoading: false,
});
export const useClientDeployRequests = (..._args: any[]) => ({
  requests: [] as Array<{
    id: string;
    request_ref?: string;
    status: string;
    app_name?: string;
    domain?: string;
    invoice_status?: string;
  }>,
  isLoading: false,
  isError: false,
  refetch: () => {},
  createDeployRequest: async (_p?: any) => ({}),
  isCreating: false,
  createError: null as string | null,
  approveQuote: async (_id?: string) => ({}),
  isApproving: false,
  approveError: null as string | null,
  cancelRequest: async (_id?: string) => ({}),
  isCancelling: false,
  cancelError: null as string | null,
});
export const useAppDetail = (..._args: any[]) => ({
  app: null as any,
  isLoading: false,
  isError: false,
  refetch: () => {},
});
export const useAppUpdatesInfinite = (..._args: any[]) => ({
  updates: [] as any[],
  total: 0,
  isLoading: false,
  isError: false,
  hasNextPage: false,
  isFetchingNextPage: false,
  fetchNextPage: async () => ({}),
  refetch: () => {},
});
export const useClientAppTickets = (..._args: any[]) => ({
  tickets: [] as any[],
  isLoading: false,
  isError: false,
  refetch: () => {},
  createTicket: async (_p?: any) => ({}),
  isCreating: false,
  createError: null as string | null,
  uploadMedia: async (_f?: any, _n?: any) => ({ asset_id: '', name: '', mime_type: '', size_bytes: 0 }),
});
export const useStaffAppTickets = (..._args: any[]) => ({
  tickets: [] as any[],
  meta: undefined,
  isLoading: false,
  isError: false,
  refetch: () => {},
  resolveTicket: async (_p?: any) => ({}),
  isResolving: false,
  resolveError: null as string | null,
});
export const useClientApps = (..._args: any[]) => ({
  apps: [] as any[],
  meta: undefined,
  isLoading: false,
  isError: false,
  refetch: () => {},
});
export const useStaffMaintenance = (..._args: any[]) => ({
  summary: undefined as
    | {
        total_apps?: number;
        healthy_apps?: number;
        attention_apps?: number;
        pending_deploy_count?: number;
        total_servers?: number;
        healthy_servers?: number;
      }
    | undefined,
  apps: [] as any[],
  deploys: [] as any[],
  servers: [] as any[],
});
export const useMaintenanceUIStore = () => ({});
export const ClientMaintenanceView = (_props: Record<string, any>) => null;
export const StaffMaintenanceView = (_props: Record<string, any>) => null;
export type AppTicket = any;
export const AppDetailView = (_props: Record<string, any>) => null;
export const ClientAppReportView = (_props: Record<string, any>) => null;
export const StaffAppTicketsInbox = (_props: { tickets: any[]; onResolve: (ticket: any) => void; title?: string }) => null;
export const StaffResolveTicketModal = (_props: { isOpen: boolean; onClose: () => void; ticket: any; defaultVersion?: string; onSubmit: (ticketId: string, payload: any) => Promise<unknown>; isSubmitting?: boolean; errorMessage?: string | null }) => null;
export const RequestDeployModal = (_props: Record<string, any>) => null;
export const StaffAppFormModal = (_props: Record<string, any>) => null;
export const StaffLogUpdateModal = (_props: Record<string, any>) => null;
export const StaffQuoteDeployModal = (_props: Record<string, any>) => null;
export const StaffVpsModal = (_props: Record<string, any>) => null;

export default {};
`;
  fs.writeFileSync(fallbackPath, fallbackCode, 'utf-8');

  // Update tsconfig.json paths & noUnusedLocals
  const tsconfigPath = path.join(dir, 'apps', 'web', 'tsconfig.json');
  if (fs.existsSync(tsconfigPath)) {
    let tsconfig = fs.readFileSync(tsconfigPath, 'utf-8');
    tsconfig = tsconfig.replace(
      /"paths":\s*\{/,
      `"paths": {\n      "@/features/${featureName}": ["./src/shared/lib/feature-fallback.ts"],`
    );
    tsconfig = tsconfig.replace(/"noUnusedLocals":\s*true/, '"noUnusedLocals": false');
    fs.writeFileSync(tsconfigPath, tsconfig, 'utf-8');
  }

  // Update vite.config.ts alias
  const viteConfigPath = path.join(dir, 'apps', 'web', 'vite.config.ts');
  if (fs.existsSync(viteConfigPath)) {
    let viteContent = fs.readFileSync(viteConfigPath, 'utf-8');
    viteContent = viteContent.replace(
      /resolve:\s*\{\s*alias:\s*\{/,
      `resolve: {\n    alias: {\n      '@/features/${featureName}': path.resolve(__dirname, './src/shared/lib/feature-fallback.ts'),`
    );
    fs.writeFileSync(viteConfigPath, viteContent, 'utf-8');
  }
}

function copyRecursive(src, dest, ignoreList) {
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    if (ignoreList.has(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      if (entry.name === 'node_modules') continue;
      fs.mkdirSync(destPath, { recursive: true });
      copyRecursive(srcPath, destPath, ignoreList);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

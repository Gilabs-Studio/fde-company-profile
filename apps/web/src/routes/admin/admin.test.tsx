import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminLayout } from './AdminLayout';
import { ActionQueuePage } from './ActionQueuePage';
import { ClientsListPage } from './ClientsListPage';
import { ClientDetailPage } from './ClientDetailPage';
import { AuditLogsPage } from './AuditLogsPage';
import { adminService } from './admin.service';
import * as SessionModule from '@/app/session';
import * as RequestsFeature from '@/features/requests';
import * as ReleasesFeature from '@/features/releases';
import * as BillingFeature from '@/features/billing';

vi.mock('@/app/session', () => ({
  useSession: vi.fn(),
}));

vi.mock('./admin.service', () => ({
  adminService: {
    listOrgs: vi.fn(),
    getOrg: vi.fn(),
    createOrg: vi.fn(),
    updateOrg: vi.fn(),
    inviteFirstOwner: vi.fn(),
    getOrgMembers: vi.fn(),
    listAuditLogs: vi.fn(),
    transitionRequest: vi.fn(),
  },
}));

vi.mock('@/features/requests', () => ({
  requestService: {
    getRequests: vi.fn(),
  },
  useRequests: vi.fn(),
  useTransitionRequest: vi.fn(),
  useRequestDetail: vi.fn(),
  useComments: vi.fn(),
  RequestListView: () => <div data-testid="request-list-view">List Request</div>,
  RequestDetailView: () => <div data-testid="request-detail-view">Detail Request</div>,
}));

vi.mock('@/features/releases', () => ({
  useReleases: vi.fn(),
  useCreateRelease: vi.fn(),
  usePublishRelease: vi.fn(),
  StaffReleaseForm: () => <div data-testid="staff-release-form">Form Rilis</div>,
  ReleaseTimeline: () => <div data-testid="release-timeline">Timeline Rilis</div>,
}));

vi.mock('@/features/billing', () => ({
  useStaffPayments: vi.fn(),
  useStaffBilling: vi.fn(),
  StaffPaymentReviewModal: () => <div data-testid="payment-review-modal">Modal Review</div>,
  StaffAssignPlanModal: () => <div data-testid="assign-plan-modal">Modal Plan</div>,
  StaffCreateInvoiceModal: () => <div data-testid="create-invoice-modal">Modal Invoice</div>,
  InvoiceList: () => <div data-testid="invoice-list">Daftar Invoice</div>,
  billingService: {
    getPaymentProofUrl: vi.fn().mockReturnValue('/api/v1/payment-proof/123'),
  },
}));

vi.mock('@/features/team', () => ({
  TeamMemberList: () => <div data-testid="team-member-list">Daftar Anggota Tim</div>,
  PendingInviteList: () => <div data-testid="pending-invite-list">Daftar Undangan</div>,
}));

function renderWithClient(ui: React.ReactElement) {
  const testQueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return render(
    <QueryClientProvider client={testQueryClient}>
      {ui}
    </QueryClientProvider>
  );
}

describe('Admin Console Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    (SessionModule.useSession as any).mockReturnValue({
      status: 'authenticated',
      user: {
        id: 'staff-1',
        name: 'Staff Operator',
        email: 'staff@gilabs.id',
        staff_role: 'staff_admin',
      },
      organization: { id: 'org-internal', name: 'GiLabs Internal' },
      permissions: ['*'],
    });

    (RequestsFeature.requestService.getRequests as any).mockResolvedValue({
      data: [],
      meta: { total: 0, page: 1, limit: 50, total_pages: 1 },
    });

    (RequestsFeature.useRequests as any).mockReturnValue({
      requests: [],
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    (RequestsFeature.useTransitionRequest as any).mockReturnValue({
      transitionRequest: vi.fn(),
      isTransitioning: false,
      errorMessage: null,
    });

    (RequestsFeature.useRequestDetail as any).mockReturnValue({
      request: null,
      history: [],
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    (RequestsFeature.useComments as any).mockReturnValue({
      comments: [],
      addComment: vi.fn(),
      isAdding: false,
      refetch: vi.fn(),
    });

    (ReleasesFeature.useReleases as any).mockReturnValue({
      data: { data: [] },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    (ReleasesFeature.useCreateRelease as any).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    });

    (ReleasesFeature.usePublishRelease as any).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    });

    (BillingFeature.useStaffBilling as any).mockReturnValue({
      plans: [],
      orgInvoices: [],
      isOrgInvoicesLoading: false,
      assignPlan: vi.fn(),
      isAssigningPlan: false,
      createInvoice: vi.fn(),
      isCreatingInvoice: false,
      sendInvoice: vi.fn(),
      voidInvoice: vi.fn(),
      refetchOrgInvoices: vi.fn(),
    });

    (BillingFeature.useStaffPayments as any).mockReturnValue({
      payments: [],
      isLoading: false,
      isError: false,
      error: null,
      confirmPayment: vi.fn(),
      isConfirming: false,
      rejectPayment: vi.fn(),
      isRejecting: false,
      refetch: vi.fn(),
    });

    (adminService.listOrgs as any).mockResolvedValue({
      data: [
        {
          id: 'org-1',
          name: 'Acme Corp',
          slug: 'acme-corp',
          status: 'active',
          active_slot_limit: 2,
          created_at: '2026-11-20T00:00:00Z',
          updated_at: '2026-11-20T00:00:00Z',
        },
      ],
      meta: { total: 1, page: 1, limit: 10, total_pages: 1 },
    });

    (adminService.getOrg as any).mockResolvedValue({
      id: 'org-1',
      name: 'Acme Corp',
      slug: 'acme-corp',
      status: 'active',
      active_slot_limit: 2,
      created_at: '2026-11-20T00:00:00Z',
      updated_at: '2026-11-20T00:00:00Z',
    });

    (adminService.getOrgMembers as any).mockResolvedValue({
      members: [
        {
          id: 'mem-1',
          user_id: 'usr-1',
          name: 'Owner Acme',
          email: 'owner@acme.com',
          role: 'owner',
          created_at: '2026-11-20T00:00:00Z',
        },
      ],
      invites: [],
    });

    (adminService.listAuditLogs as any).mockResolvedValue({
      data: [
        {
          id: 'aud-1',
          org_id: 'org-1',
          actor_id: 'usr-1',
          actor_email: 'staff@gilabs.id',
          action: 'STAFF_ORG_UPDATE',
          target_type: 'organization',
          target_id: 'org-1',
          details: { old_limit: 1, new_limit: 2 },
          ip_address: '127.0.0.1',
          created_at: '2026-11-24T12:00:00Z',
        },
      ],
      meta: { total: 1, page: 1, limit: 20, total_pages: 1 },
    });
  });

  describe('AdminLayout', () => {
    it('renders staff console layout with header and sidebar for staff user', () => {
      renderWithClient(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<div data-testid="child-content">Konten Admin</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText((_, el) => el?.textContent?.trim() === 'Konsol Staf GiLabs')).toBeInTheDocument();
      expect(screen.getAllByText('Staf Admin').length).toBeGreaterThan(0);
      expect(screen.getByText('Antrean Tindakan')).toBeInTheDocument();
      expect(screen.getByText('Daftar Klien')).toBeInTheDocument();
      expect(screen.getByText('Log Audit')).toBeInTheDocument();
      expect(screen.getByTestId('child-content')).toBeInTheDocument();
    });

    it('denies access if user is not staff', () => {
      (SessionModule.useSession as any).mockReturnValue({
        status: 'authenticated',
        user: { id: 'usr-client', name: 'Client User', email: 'client@example.com', staff_role: null },
        organization: { id: 'org-1', name: 'Acme Corp' },
        permissions: ['*'],
      });

      renderWithClient(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<div>Konten Terlarang</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('403 - Akses Ditolak')).toBeInTheDocument();
      expect(screen.queryByText('Konten Terlarang')).not.toBeInTheDocument();
    });
  });

  describe('ActionQueuePage', () => {
    it('renders 3 queue tabs and empty states when no items', async () => {
      renderWithClient(
        <MemoryRouter>
          <ActionQueuePage />
        </MemoryRouter>
      );

      expect(screen.getByText('Antrean Perlu Tindakan')).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByText(/Request Baru Inbox/)).toBeInTheDocument();
        expect(screen.getByText(/Request Dalam Review/)).toBeInTheDocument();
        expect(screen.getByText(/Pembayaran Menunggu Tinjauan/)).toBeInTheDocument();
        expect(screen.getByText('Antrean Inbox Bersih')).toBeInTheDocument();
      });
    });

    it('renders inbox requests when data is present', async () => {
      (RequestsFeature.requestService.getRequests as any).mockResolvedValue({
        data: [
          {
            id: 'req-1',
            number: 'REQ-001',
            title: 'Request Baru dari Klien A',
            org_id: 'org-1',
            status: 'inbox',
            priority: 'high',
            requested_by_name: 'Client User',
            created_at: '2026-11-24T10:00:00Z',
          },
        ],
        meta: { total: 1, page: 1, limit: 50, total_pages: 1 },
      });

      renderWithClient(
        <MemoryRouter>
          <ActionQueuePage />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Request Baru dari Klien A')).toBeInTheDocument();
        expect(screen.getByText('Proses')).toBeInTheDocument();
      });
    });
  });

  describe('ClientsListPage', () => {
    it('renders client list search, filter, and table data', async () => {
      renderWithClient(
        <MemoryRouter>
          <ClientsListPage />
        </MemoryRouter>
      );

      expect(screen.getByText('Daftar Klien')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Cari berdasarkan nama atau slug klien...')).toBeInTheDocument();
      expect(screen.getByText('Buat Klien Baru')).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText('Acme Corp')).toBeInTheDocument();
        expect(screen.getByText('acme-corp')).toBeInTheDocument();
        expect(screen.getAllByText('Aktif').length).toBeGreaterThan(0);
      });
    });

    it('opens create client modal on button click', async () => {
      renderWithClient(
        <MemoryRouter>
          <ClientsListPage />
        </MemoryRouter>
      );

      fireEvent.click(screen.getByText('Buat Klien Baru'));

      await waitFor(() => {
        expect(screen.getByText('Buat Organisasi Klien Baru')).toBeInTheDocument();
        expect(screen.getByText('Nama Organisasi')).toBeInTheDocument();
        expect(screen.getByText('Slug Domain Organisasi')).toBeInTheDocument();
        expect(screen.getByText('Kapasitas Slot Task Aktif')).toBeInTheDocument();
        expect(screen.getByText('Email Pemilik Pertama (First Owner)')).toBeInTheDocument();
      });
    });
  });

  describe('ClientDetailPage', () => {
    it('renders client detail header and navigation tabs', async () => {
      renderWithClient(
        <MemoryRouter initialEntries={['/admin/clients/org-1']}>
          <Routes>
            <Route path="/admin/clients/:id" element={<ClientDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByRole('heading', { level: 1, name: 'Acme Corp' })).toBeInTheDocument();
        expect(screen.getByText(/Domain \/ Slug:/)).toBeInTheDocument();
        expect(screen.getAllByText('Aktif').length).toBeGreaterThan(0);
      });

      expect(screen.getByText('Ringkasan')).toBeInTheDocument();
      expect(screen.getByText(/Requests/)).toBeInTheDocument();
      expect(screen.getByText(/Catatan Rilis/)).toBeInTheDocument();
      expect(screen.getByText(/Tagihan/)).toBeInTheDocument();
      expect(screen.getByText(/Tim Klien/)).toBeInTheDocument();
    });

    it('allows opening slot limit change modal', async () => {
      renderWithClient(
        <MemoryRouter initialEntries={['/admin/clients/org-1']}>
          <Routes>
            <Route path="/admin/clients/:id" element={<ClientDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      const slotBtn = await screen.findByText(/ubah kuota/i);
      fireEvent.click(slotBtn.closest('button') || slotBtn);

      await waitFor(() => {
        expect(screen.getByText('Ubah Kuota Slot Task Aktif')).toBeInTheDocument();
      });
    });
  });

  describe('AuditLogsPage', () => {
    it('renders audit logs filter and log records', async () => {
      renderWithClient(
        <MemoryRouter>
          <AuditLogsPage />
        </MemoryRouter>
      );

      expect(screen.getByText('Log Audit Sistem')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Filter berdasarkan Org ID...')).toBeInTheDocument();
      expect(screen.getByText('Jenis Aksi')).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText('STAFF_ORG_UPDATE')).toBeInTheDocument();
        expect(screen.getByText('old_limit: 1, new_limit: 2')).toBeInTheDocument();
      });
    });
  });
});

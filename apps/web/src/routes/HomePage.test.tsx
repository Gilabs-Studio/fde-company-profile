import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HomePage } from './HomePage';
import * as RequestsFeature from '@/features/requests';
import * as ReleasesFeature from '@/features/releases';
import * as BillingFeature from '@/features/billing';
import * as SessionModule from '@/app/session';

// Mocks
vi.mock('@/app/session', () => ({
  useSession: vi.fn(),
}));

vi.mock('@/features/requests', () => ({
  useCapacity: vi.fn(),
  useRequests: vi.fn(),
}));

vi.mock('@/features/releases', () => ({
  useReleases: vi.fn(),
}));

vi.mock('@/features/billing', () => ({
  useInvoices: vi.fn(),
}));

describe('Client Dashboard (HomePage) & Widgets', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    (SessionModule.useSession as any).mockReturnValue({
      user: { id: 'usr-1', name: 'John Doe', email: 'john@example.com' },
      organization: { id: 'org-1', name: 'Acme Corp', active_slot_limit: 2 },
      permissions: ['*'],
    });

    (RequestsFeature.useCapacity as any).mockReturnValue({
      capacity: {
        active_slots_used: 1,
        active_slot_limit: 2,
        status_counts: { active: 1, planned: 2, in_review: 1, done: 5, inbox: 0, parked: 0, canceled: 0 },
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
      isSlotFull: false,
    });

    (RequestsFeature.useRequests as any).mockReturnValue({
      requests: [
        { id: 'req-1', position: 10, title: 'Fitur Ekspor CSV', requested_by_name: 'John' },
      ],
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    (ReleasesFeature.useReleases as any).mockReturnValue({
      data: {
        data: [
          {
            id: 'rel-1',
            title: 'Rilis Versi 1.1',
            summary: 'Pembaruan stabilitas dashboard',
            published_at: '2026-11-24T10:00:00Z',
            items: [{ id: 'item-1' }],
          },
        ],
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    (BillingFeature.useInvoices as any).mockReturnValue({
      invoices: [
        {
          id: 'inv-1',
          number: 'INV/2026/11/001',
          total: 7500000,
          status: 'sent',
          due_date: '2026-12-01T00:00:00Z',
        },
      ],
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });
  });

  it('renders all 4 widgets successfully with welcome message', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByText(/Selamat Datang, John Doe!/i)).toBeInTheDocument();
    expect(screen.getByText(/Acme Corp/i)).toBeInTheDocument();

    // Widget 1: Kapasitas
    expect(screen.getByTestId('widget-capacity')).toBeInTheDocument();
    expect(screen.getByText('1 / 2 Slot Digunakan')).toBeInTheDocument();

    // Widget 2: Pending Review
    expect(screen.getByTestId('widget-pending-review')).toBeInTheDocument();
    expect(screen.getByText('Fitur Ekspor CSV')).toBeInTheDocument();

    // Widget 3: Rilis Terbaru
    expect(screen.getByTestId('widget-latest-release')).toBeInTheDocument();
    expect(screen.getByText('Rilis Versi 1.1')).toBeInTheDocument();

    // Widget 4: Invoice
    expect(screen.getByTestId('widget-unpaid-invoices')).toBeInTheDocument();
    expect(screen.getByText('INV/2026/11/001')).toBeInTheDocument();
  });

  it('TC-06: Isolasi Kegagalan Widget - Satu widget error tidak merusak widget lainnya', () => {
    const mockRefetchInvoices = vi.fn();

    // Sengaja buat useInvoices gagal (HTTP 500)
    (BillingFeature.useInvoices as any).mockReturnValue({
      invoices: [],
      isLoading: false,
      isError: true,
      error: new Error('Server billing sedang dalam pemeliharaan'),
      refetch: mockRefetchInvoices,
    });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    // Widget 1, 2, 3 tetap tampil normal!
    expect(screen.getByTestId('widget-capacity')).toBeInTheDocument();
    expect(screen.getByTestId('widget-pending-review')).toBeInTheDocument();
    expect(screen.getByTestId('widget-latest-release')).toBeInTheDocument();

    // Widget 4 (Billing) menampilkan ErrorState mandiri dengan tombol Coba Lagi
    expect(screen.getByText('Gagal Memuat Tagihan')).toBeInTheDocument();
    expect(screen.getByText('Server billing sedang dalam pemeliharaan')).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /Coba Lagi/i });
    expect(retryBtn).toBeInTheDocument();
    fireEvent.click(retryBtn);
    expect(mockRefetchInvoices).toHaveBeenCalledTimes(1);
  });

  it('renders useful empty states when data is empty', () => {
    (RequestsFeature.useRequests as any).mockReturnValue({
      requests: [],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    (ReleasesFeature.useReleases as any).mockReturnValue({
      data: { data: [] },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    (BillingFeature.useInvoices as any).mockReturnValue({
      invoices: [{ id: 'inv-paid', status: 'paid' }],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByText('Tidak Ada Request Menunggu Review')).toBeInTheDocument();
    expect(screen.getByText('Belum Ada Catatan Rilis')).toBeInTheDocument();
    expect(screen.getByText('Semua Tagihan Lunas!')).toBeInTheDocument();
  });
});

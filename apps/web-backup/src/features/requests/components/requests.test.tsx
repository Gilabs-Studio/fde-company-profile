import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { CapacityMeter } from './CapacityMeter';
import { RequestCard } from './RequestCard';
import { RequestFilterBar } from './RequestFilterBar';
import { RequestListView } from './RequestListView';
import { RequestBoardView } from './RequestBoardView';
import { RequestFormModal } from './RequestFormModal';
import type { RequestItem } from '../types/request.types';

const mockRequest: RequestItem = {
  id: 'req-01',
  org_id: 'org-01',
  request_number: 42,
  title: 'Integrasi Payment Gateway',
  description: 'Integrasi sistem pembayaran dengan webhook otomatis',
  acceptance_criteria: 'Webhook diverifikasi dengan signature valid',
  kind: 'integration',
  priority: 'urgent',
  status: 'active',
  position: 1,
  requested_by: 'user-01',
  requested_by_name: 'Budi Santoso',
  started_at: '2026-11-20T10:00:00Z',
  created_at: '2026-11-19T08:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

describe('Requests UI Components', () => {
  describe('CapacityMeter', () => {
    it('renders capacity usage and progress bar', () => {
      render(
        <CapacityMeter
          capacity={{
            active_slot_limit: 2,
            active_slots_used: 1,
            available_slots: 1,
            status_counts: {
              inbox: 3,
              planned: 1,
              active: 1,
              in_review: 0,
              done: 5,
              parked: 0,
              cancelled: 0,
            },
          }}
          isLoading={false}
          isSlotFull={false}
        />
      );

      expect(screen.getByText(/Kapasitas Task Aktif/i)).toBeInTheDocument();
      expect(screen.getByText(/1 dari 2 Task Aktif/i)).toBeInTheDocument();
      expect(screen.getByText(/Inbox: 3/i)).toBeInTheDocument();
    });

    it('renders warning when capacity is full', () => {
      render(
        <CapacityMeter
          capacity={{
            active_slot_limit: 2,
            active_slots_used: 2,
            available_slots: 0,
            status_counts: {
              inbox: 0,
              planned: 0,
              active: 2,
              in_review: 0,
              done: 0,
              parked: 0,
              cancelled: 0,
            },
          }}
          isLoading={false}
          isSlotFull={true}
        />
      );

      expect(screen.getByText(/Kapasitas Penuh \(2\/2\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Semua slot task aktif sedang dikerjakan/i)).toBeInTheDocument();
    });
  });

  describe('RequestCard', () => {
    it('renders request details correctly and handles click', () => {
      const handleClick = vi.fn();
      render(<RequestCard request={mockRequest} onClick={handleClick} />);

      expect(screen.getByText('REQ-042')).toBeInTheDocument();
      expect(screen.getByText('Integrasi Payment Gateway')).toBeInTheDocument();
      expect(screen.getByText('Mendesak')).toBeInTheDocument();
      expect(screen.getByText('Integrasi')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /REQ-042/i }));
      expect(handleClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('RequestListView 4 UX States', () => {
    it('renders loading state with skeleton', () => {
      const { container } = render(
        <RequestListView
          requests={[]}
          isLoading={true}
          isError={false}
          onRetry={vi.fn()}
          onSelectRequest={vi.fn()}
        />
      );

      // Skeletons rendered
      expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);
    });

    it('renders error state with retry button', () => {
      const handleRetry = vi.fn();
      render(
        <RequestListView
          requests={[]}
          isLoading={false}
          isError={true}
          errorMessage="Koneksi database terputus"
          onRetry={handleRetry}
          onSelectRequest={vi.fn()}
        />
      );

      expect(screen.getByText(/Gagal Memuat Backlog Request/i)).toBeInTheDocument();
      expect(screen.getByText(/Koneksi database terputus/i)).toBeInTheDocument();

      const retryBtn = screen.getByRole('button', { name: /Coba Lagi/i });
      fireEvent.click(retryBtn);
      expect(handleRetry).toHaveBeenCalledTimes(1);
    });

    it('renders empty state with create action', () => {
      const handleCreate = vi.fn();
      render(
        <RequestListView
          requests={[]}
          isLoading={false}
          isError={false}
          onRetry={vi.fn()}
          onSelectRequest={vi.fn()}
          onCreateNew={handleCreate}
          canCreate={true}
        />
      );

      expect(screen.getByText(/Belum Ada Request/i)).toBeInTheDocument();
      const createBtn = screen.getByRole('button', { name: /Buat Request Baru/i });
      fireEvent.click(createBtn);
      expect(handleCreate).toHaveBeenCalledTimes(1);
    });

    it('renders request rows in success state and handles selection', () => {
      const handleSelect = vi.fn();
      render(
        <RequestListView
          requests={[mockRequest]}
          isLoading={false}
          isError={false}
          onRetry={vi.fn()}
          onSelectRequest={handleSelect}
        />
      );

      expect(screen.getByText('REQ-042')).toBeInTheDocument();
      expect(screen.getByText('Integrasi Payment Gateway')).toBeInTheDocument();
      expect(screen.getByText('Budi Santoso')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /REQ-042/i }));
      expect(handleSelect).toHaveBeenCalledWith(mockRequest);
    });
  });

  describe('RequestBoardView', () => {
    it('renders columns and places requests in correct status column', () => {
      const handleSelect = vi.fn();
      render(
        <RequestBoardView
          requests={[mockRequest]}
          isLoading={false}
          isError={false}
          onRetry={vi.fn()}
          onSelectRequest={handleSelect}
        />
      );

      // Active column should contain the mockRequest
      const activeSection = screen.getByLabelText(/Kolom Aktif/i);
      expect(activeSection).toBeInTheDocument();
      expect(activeSection).toHaveTextContent('Integrasi Payment Gateway');

      // Click card
      fireEvent.click(screen.getByRole('button', { name: /REQ-042/i }));
      expect(handleSelect).toHaveBeenCalledWith(mockRequest);
    });
  });

  describe('RequestFilterBar', () => {
    it('handles filter changes and view mode toggling', () => {
      const handleFilterChange = vi.fn();
      const handleToggleView = vi.fn();
      const handleReset = vi.fn();

      render(
        <RequestFilterBar
          filters={{ search: 'payment' }}
          onFilterChange={handleFilterChange}
          onReset={handleReset}
          viewMode="list"
          onToggleView={handleToggleView}
        />
      );

      // Reset button visible when search filter exists
      const resetBtn = screen.getByRole('button', { name: /Reset Filter/i });
      fireEvent.click(resetBtn);
      expect(handleReset).toHaveBeenCalledTimes(1);

      // Toggle to board
      const boardBtn = screen.getByRole('button', { name: /Papan/i });
      fireEvent.click(boardBtn);
      expect(handleToggleView).toHaveBeenCalledWith('board');
    });
  });

  describe('RequestFormModal', () => {
    it('validates fields and submits form', async () => {
      const handleSubmit = vi.fn();
      const handleClose = vi.fn();

      render(
        <RequestFormModal
          isOpen={true}
          onClose={handleClose}
          onSubmit={handleSubmit}
          isLoading={false}
        />
      );

      expect(screen.getByText('Buat Backlog Request Baru')).toBeInTheDocument();

      const titleInput = screen.getByPlaceholderText(/Contoh: Tambah export CSV/i);
      const descInput = screen.getByPlaceholderText(/Jelaskan kebutuhan/i);
      const submitBtn = screen.getByRole('button', { name: 'Buat Request' });

      // Enter valid data
      fireEvent.change(titleInput, { target: { value: 'Fitur Dashboard Baru' } });
      fireEvent.change(descInput, { target: { value: 'Deskripsi lengkap untuk fitur dashboard baru' } });

      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(handleSubmit).toHaveBeenCalled();
      });
    });
  });
});

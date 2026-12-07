// @vitest-environment jsdom
import * as React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { GanttTimeline } from '../GanttTimeline';
import type { RequestItem } from '../../types/request.types';

vi.mock('@/i18n/routing', () => ({
  Link: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
});

const todayISO = new Date().toISOString().slice(0, 10);

const sampleRequest: RequestItem = {
  id: 'req-1',
  org_id: 'org-1',
  org_name: 'PT Nusantara',
  request_number: 1,
  formatted_number: 'REQ-1',
  title: 'Landing Page Company',
  description: 'Membuat landing page responsif',
  acceptance_criteria: '',
  kind: 'feature',
  priority: 'high',
  status: 'active',
  position: 1000,
  requested_by: 'usr-1',
  requested_by_name: 'Budi',
  target_start_date: todayISO,
  target_end_date: todayISO,
  client_reordered: true,
  roadmap_items: [
    {
      id: 'm-1',
      title: '1. Hero Section',
      priority_order: 1,
      done: true,
      start_date: todayISO,
      end_date: todayISO,
    },
    {
      id: 'm-2',
      title: '2. Integrasi Lead Form',
      priority_order: 2,
      done: false,
      start_date: todayISO,
      end_date: todayISO,
    },
  ],
  created_at: `${todayISO}T00:00:00Z`,
  updated_at: `${todayISO}T00:00:00Z`,
};

describe('GanttTimeline', () => {
  it('merender parent project tanpa indikator Urutan diubah maupun tombol Atur Jadwal / Mulai', () => {
    render(
      <GanttTimeline
        isStaff
        requests={[sampleRequest]}
        total={15}
        page={1}
        perPage={10}
        onPageChange={vi.fn()}
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        searchQuery=""
        onSearchQueryChange={vi.fn()}
        subscriptionEndDate={todayISO}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
      />
    );

    expect(screen.getByText('Landing Page Company')).toBeTruthy();
    expect(screen.queryByText('Urutan diubah')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Atur Jadwal' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mulai' })).toBeNull();
    expect(screen.getByText('50%')).toBeTruthy();
    expect(screen.getAllByText('1. Hero Section').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('2. Integrasi Lead Form').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(new RegExp(`Batas Siklus Langganan \\(${todayISO}\\)`))).toBeTruthy();
  });

  it('dapat membuka/menutup child milestone via tombol aria-expanded dan mengganti halaman server-side', () => {
    const onPageChange = vi.fn();
    render(
      <GanttTimeline
        isStaff={false}
        requests={[sampleRequest]}
        total={20}
        page={1}
        perPage={10}
        onPageChange={onPageChange}
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        searchQuery=""
        onSearchQueryChange={vi.fn()}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
      />
    );

    const toggleBtn = screen.getByRole('button', { name: 'Buka detail Landing Page Company' });
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(toggleBtn);
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('1. Hero Section')).toBeNull();

    const page2Btn = screen.getByRole('button', { name: '2' });
    fireEvent.click(page2Btn);
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('menampilkan kapasitas slot harian lintas project untuk klien tanpa memblokir', () => {
    const secondProject: RequestItem = {
      ...sampleRequest,
      id: 'req-2',
      request_number: 2,
      formatted_number: 'REQ-2',
      title: 'Dashboard Operasional',
      roadmap_items: [
        {
          id: 'm-2-1',
          title: 'Rekap Penjualan',
          priority_order: 1,
          done: false,
          start_date: todayISO,
          end_date: todayISO,
        },
        {
          id: 'm-2-2',
          title: 'Export CSV',
          priority_order: 2,
          done: false,
          start_date: todayISO,
          end_date: todayISO,
        },
      ],
    };

    render(
      <GanttTimeline
        isStaff={false}
        requests={[sampleRequest, secondProject]}
        slotCalculationRequests={[sampleRequest, secondProject]}
        activeSlotLimit={2}
        planName="Growth"
        total={2}
        page={1}
        perPage={10}
        onPageChange={vi.fn()}
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        searchQuery=""
        onSearchQueryChange={vi.fn()}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
      />
    );

    expect(screen.getByText(/Slot hari ini: 3\/2/)).toBeTruthy();
    expect(screen.getByText('Slot / hari (2 slot aktif)')).toBeTruthy();
    expect(screen.getAllByText('3/2').length).toBeGreaterThanOrEqual(1);
  });
});

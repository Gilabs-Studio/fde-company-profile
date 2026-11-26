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
  it('merender parent project beserta progress % dan child milestone', () => {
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
    expect(screen.getByText('Urutan diubah')).toBeTruthy();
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

  it('mengizinkan Staff membuka editor Atur Jadwal berlebar dinamis dan menyimpan target tanggal', () => {
    const onSaveSchedule = vi.fn();
    const { container } = render(
      <GanttTimeline
        isStaff
        requests={[sampleRequest]}
        total={1}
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
        onSaveSchedule={onSaveSchedule}
      />
    );

    expect(container.querySelector('.gantt-scroll-container')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Atur Jadwal' }));
    expect(container.querySelector('.gantt-inline-panel')).toBeTruthy();
    const startInput = screen.getByLabelText('Mulai') as HTMLInputElement;
    const endInput = screen.getByLabelText('Target Selesai') as HTMLInputElement;
    fireEvent.change(startInput, { target: { value: '2026-12-01' } });
    fireEvent.change(endInput, { target: { value: '2026-12-08' } });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Jadwal' }));

    expect(onSaveSchedule).toHaveBeenCalledWith('req-1', {
      target_start_date: '2026-12-01',
      target_end_date: '2026-12-08',
      developer_note: '',
    });
  });
});

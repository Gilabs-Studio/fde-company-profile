// @vitest-environment jsdom
import * as React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { WorkspaceView } from '../WorkspaceView';
import type { WorkspaceRequestSummary } from '../../types/workspace.types';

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

const baseRequest: WorkspaceRequestSummary = {
  id: 'req-1',
  request_number: 1,
  formatted_number: 'REQ-1',
  title: 'Marketplace / E-Commerce',
  description: 'Marketplace B2B dengan katalog grosir.',
  kind: 'feature',
  priority: 'normal',
  ui_style: 'clay',
  color_theme: 'emerald',
  status: 'inbox',
  requested_by_name: 'Client Owner',
  created_at: '2026-11-26T00:00:00Z',
  roadmap_items: [
    {
      id: 'item-1',
      title: 'Katalog Produk',
      kind: 'feature',
      description: 'Filter cepat dan pencarian SKU.',
      priority_order: 1,
      done: false,
      start_date: '2026-11-26',
      end_date: '2026-11-28',
    },
    {
      id: 'item-2',
      title: 'Integrasi Payment',
      kind: 'integration',
      description: 'Virtual account otomatis.',
      priority_order: 2,
      done: false,
    },
  ],
};

describe('WorkspaceView Permissions & Minimalist Feature Dialog', () => {
  it('menyembunyikan Konfirmasi Perkiraan FDE, tambah/hapus/reorder untuk Developer dan menampilkan status jadwal + Approve Request', () => {
    const onTransitionStatus = vi.fn();

    render(
      <WorkspaceView
        isStaff={true}
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="roadmap"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[baseRequest]}
        isRequestsLoading={false}
        selectedRequest={baseRequest}
        messages={[]}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
        onAddRoadmapItem={vi.fn()}
        onUpdateRoadmap={vi.fn()}
        onTransitionStatus={onTransitionStatus}
      />
    );

    expect(screen.queryByText('Konfirmasi Perkiraan FDE')).toBeNull();
    expect(screen.queryByRole('button', { name: /Project Baru/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Tambah Fitur/i })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Naik' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Turun' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Hapus' })).toBeNull();

    expect(screen.getByText(/Terjadwal 11-26–11-28/)).toBeTruthy();
    expect(screen.getByText('Belum Dijadwalkan')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Approve Request' }));
    expect(onTransitionStatus).toHaveBeenCalledWith('req-1', 'planned', 'Request disetujui FDE');
  });

  it('menampilkan tombol ringkas Tambah Fitur untuk Klien dan membuka dialog fitur baru', () => {
    const onAddRoadmapItem = vi.fn();

    render(
      <WorkspaceView
        isStaff={false}
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="roadmap"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[baseRequest]}
        isRequestsLoading={false}
        selectedRequest={baseRequest}
        messages={[]}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
        onAddRoadmapItem={onAddRoadmapItem}
        onUpdateRoadmap={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Tambah Fitur/i }));
    expect(screen.getByText('Tambah Fitur Baru')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Tambah request di project ini'), {
      target: { value: 'Laporan Bulanan' },
    });
    fireEvent.change(screen.getByLabelText('Kategori fitur baru'), {
      target: { value: 'improvement' },
    });
    fireEvent.change(screen.getByLabelText('Deskripsi fitur baru'), {
      target: { value: 'Ekspor CSV otomatis setiap akhir bulan.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Fitur' }));

    expect(onAddRoadmapItem).toHaveBeenCalledWith('req-1', {
      title: 'Laporan Bulanan',
      kind: 'improvement',
      description: 'Ekspor CSV otomatis setiap akhir bulan.',
    });
  });

  it('tidak menampilkan tombol Naik/Turun untuk Klien dan mendukung reorder lewat drag handle', () => {
    const onUpdateRoadmap = vi.fn();

    render(
      <WorkspaceView
        isStaff={false}
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="roadmap"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[baseRequest]}
        isRequestsLoading={false}
        selectedRequest={baseRequest}
        messages={[]}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
        onAddRoadmapItem={vi.fn()}
        onUpdateRoadmap={onUpdateRoadmap}
      />
    );

    expect(screen.queryByRole('button', { name: 'Naik' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Turun' })).toBeNull();

    const handleSecond = screen.getByRole('button', {
      name: /Seret atau tekan panah atas\/bawah untuk mengurutkan Integrasi Payment/i,
    });
    fireEvent.keyDown(handleSecond, { key: 'ArrowUp' });

    expect(onUpdateRoadmap).toHaveBeenCalledTimes(1);
    expect(onUpdateRoadmap.mock.calls[0][0]).toBe('req-1');
    expect(onUpdateRoadmap.mock.calls[0][1][0].title).toBe('Integrasi Payment');
    expect(onUpdateRoadmap.mock.calls[0][1][1].title).toBe('Katalog Produk');
  });
});

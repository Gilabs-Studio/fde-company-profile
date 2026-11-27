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

const longMarkdownDesc = [
  'Paragraf pertama tentang arsitektur portal.',
  '',
  '- Item fitur satu',
  '- Item fitur dua',
  '- Item fitur tiga',
  '- Item fitur empat',
  '- Item fitur lima detail panjang sekali untuk memicu collapse.',
].join('\n');

const baseRequest: WorkspaceRequestSummary = {
  id: 'req-1',
  org_id: 'org-1',
  org_name: 'PT Nusantara',
  request_number: 1,
  formatted_number: 'REQ-1',
  title: 'Marketplace / E-Commerce',
  description: longMarkdownDesc,
  kind: 'feature',
  priority: 'normal',
  ui_style: 'clay',
  color_theme: 'emerald',
  status: 'planned',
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

describe('WorkspaceView UX Cleanup, Markdown Collapsible & Completion Flow', () => {
  it('mengarahkan link kembali Developer ke Detail Klien, menyembunyikan badge berlebihan, dan mendukung modal selesai lean', () => {
    const onCompleteMilestone = vi.fn();
    const onDeliverSourceCode = vi.fn();

    render(
      <WorkspaceView
        isStaff={true}
        selectedOrgId="org-1"
        backHref="/clients/org-1"
        backLabel="PT Nusantara"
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
        onCompleteMilestone={onCompleteMilestone}
        onDeliverSourceCode={onDeliverSourceCode}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
        onAddRoadmapItem={vi.fn()}
        onUpdateRoadmap={vi.fn()}
        onTransitionStatus={vi.fn()}
      />
    );

    const backLink = screen.getByRole('link', { name: 'PT Nusantara' });
    expect(backLink.getAttribute('href')).toBe('/clients/org-1');

    // Indikator style/color/status di samping title dihapus
    expect(screen.queryByText('clay')).toBeNull();
    expect(screen.queryByText('emerald')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mulai Kerjakan' })).toBeNull();

    // Planned request masih bisa langsung Kirim Review & Deliver Source Code
    expect(screen.getByRole('button', { name: 'Kirim Review' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Deliver Source Code/i })).toBeTruthy();

    // Deskripsi pure markdown terformat & ada toggle Lihat selengkapnya
    expect(screen.getByRole('button', { name: /Lihat selengkapnya/i })).toBeTruthy();

    // Centang fitur membuka modal Selesaikan lean
    fireEvent.click(screen.getByLabelText('Selesai Katalog Produk'));
    expect(screen.getByText('Selesaikan: Katalog Produk')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Catatan'), {
      target: { value: 'Katalog SKU aktif.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(onCompleteMilestone).toHaveBeenCalledTimes(1);
  });

  it('memindahkan tombol Tambah Fitur ke pojok kanan atas menggantikan Project Baru untuk Klien', () => {
    const onAddRoadmapItem = vi.fn();

    render(
      <WorkspaceView
        isStaff={false}
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="roadmap"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[{ ...baseRequest, status: 'inbox' }]}
        isRequestsLoading={false}
        selectedRequest={{ ...baseRequest, status: 'inbox' }}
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

    expect(screen.queryByRole('button', { name: /Project Baru/i })).toBeNull();
    const addButtons = screen.getAllByRole('button', { name: /Tambah Fitur/i });
    expect(addButtons).toHaveLength(1);

    fireEvent.click(addButtons[0]);
    expect(screen.getByRole('heading', { name: 'Tambah Fitur' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Tambah request di project ini'), {
      target: { value: 'Laporan Bulanan' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Fitur' }));
    expect(onAddRoadmapItem).toHaveBeenCalledWith('req-1', {
      title: 'Laporan Bulanan',
      kind: 'feature',
      description: '',
    });
  });

  it('mengizinkan Engineer menambah fitur beserta jadwal opsional dari header workspace', () => {
    const onAddRoadmapItem = vi.fn();

    render(
      <WorkspaceView
        isStaff={true}
        selectedOrgId="org-1"
        backHref="/clients/org-1"
        backLabel="PT Nusantara"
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
        onDeliverSourceCode={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
        onAddRoadmapItem={onAddRoadmapItem}
        onUpdateRoadmap={vi.fn()}
      />
    );

    const addBtn = screen.getByRole('button', { name: /Tambah Fitur/i });
    fireEvent.click(addBtn);

    fireEvent.change(screen.getByLabelText('Tambah request di project ini'), {
      target: { value: 'Buku Besar' },
    });
    fireEvent.change(screen.getByLabelText('Mulai (opsional)'), {
      target: { value: '2026-12-01' },
    });
    fireEvent.change(screen.getByLabelText('Selesai (opsional)'), {
      target: { value: '2026-12-03' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Fitur' }));

    expect(onAddRoadmapItem).toHaveBeenCalledWith('req-1', {
      title: 'Buku Besar',
      kind: 'feature',
      description: '',
      start_date: '2026-12-01',
      end_date: '2026-12-03',
    });
  });
});

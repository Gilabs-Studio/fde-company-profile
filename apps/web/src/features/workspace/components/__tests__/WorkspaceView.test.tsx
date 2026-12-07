// @vitest-environment jsdom
import * as React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { WorkspaceView } from '../WorkspaceView';
import type { WorkspaceMessage, WorkspaceRequestSummary } from '../../types/workspace.types';
import fs from 'fs';
import path from 'path';

vi.mock('@/i18n/routing', () => ({
  Link: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const memoryStorage = new Map<string, string>();
const mockLocalStorage = {
  getItem: (key: string) => memoryStorage.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memoryStorage.set(key, String(value));
  },
  removeItem: (key: string) => {
    memoryStorage.delete(key);
  },
  clear: () => {
    memoryStorage.clear();
  },
};

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
  configurable: true,
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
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
        activeSlotLimit={2}
        planName="Growth"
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

    // Visual brief metadata (prioritas, gaya tampilan, palet warna) & info slot tampil di brief
    expect(screen.getByText('Prioritas: Normal')).toBeTruthy();
    expect(screen.getByText('Gaya: Clay')).toBeTruthy();
    expect(screen.getByLabelText('Palet warna project')).toBeTruthy();
    expect(screen.getByText(/Slot hari ini: 0\/2/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Mulai Kerjakan' })).toBeNull();

    // Fitur review project dihapus, namun Deliver Source Code tetap tersedia
    expect(screen.queryByRole('button', { name: 'Kirim Review' })).toBeNull();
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
        activeSlotLimit={2}
        planName="Growth"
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

  it('menyelaraskan pesan milik sendiri di kanan dan lawan bicara di kiri untuk Client dan Developer', () => {
    const sampleMessages: WorkspaceMessage[] = [
      {
        id: 'm1',
        org_id: 'org-1',
        channel: 'req:req-1',
        request_ref: 'req-1',
        request_title_snapshot: 'Marketplace / E-Commerce',
        sender_id: 'u-client',
        sender_name: 'Budi Klien',
        sender_role: 'client',
        body: 'Pesan dari klien',
        created_at: '2026-11-27T01:00:00Z',
      },
      {
        id: 'm2',
        org_id: 'org-1',
        channel: 'req:req-1',
        request_ref: 'req-1',
        request_title_snapshot: 'Marketplace / E-Commerce',
        sender_id: 'u-staff',
        sender_name: 'Rina FDE',
        sender_role: 'staff',
        body: 'Balasan dari developer',
        created_at: '2026-11-27T01:01:00Z',
      },
    ];

    const { unmount } = render(
      <WorkspaceView
        isStaff={true}
        selectedOrgId="org-1"
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="chat"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[baseRequest]}
        isRequestsLoading={false}
        selectedRequest={baseRequest}
        messages={sampleMessages}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
      />
    );

    // Bagi staff: pesan staff berada di kanan (label "Anda · ..."), pesan klien di kiri dengan badge "Klien"
    expect(screen.getByText(/Anda ·/)).toBeTruthy();
    expect(screen.getByText('Budi Klien')).toBeTruthy();
    expect(screen.getByText('Klien')).toBeTruthy();
    expect(screen.queryByText('FDE')).toBeNull();
    unmount();

    render(
      <WorkspaceView
        isStaff={false}
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="chat"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[baseRequest]}
        isRequestsLoading={false}
        selectedRequest={baseRequest}
        messages={sampleMessages}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
      />
    );

    // Bagi klien: pesan klien di kanan (label "Anda · ..."), pesan staff di kiri dengan badge "FDE"
    expect(screen.getByText(/Anda ·/)).toBeTruthy();
    expect(screen.getByText('Rina FDE')).toBeTruthy();
    expect(screen.getByText('FDE')).toBeTruthy();
  });

  it('menghapus alur review, menjaga project tetap aktif untuk Tambah Fitur, serta memisahkan fitur baru selesai dan arsip riwayat dibaca', () => {
    const onMarkRoadmapItemsRead = vi.fn();
    const recurringRequest: WorkspaceRequestSummary = {
      ...baseRequest,
      status: 'done',
      roadmap_items: [
        {
          id: 'active-1',
          title: 'Checkout QRIS',
          kind: 'feature',
          priority_order: 1,
          done: false,
        },
        {
          id: 'done-unread',
          title: 'Export CSV Laporan',
          kind: 'feature',
          priority_order: 2,
          done: true,
        },
        {
          id: 'done-read',
          title: 'Setup Domain Awal',
          kind: 'feature',
          priority_order: 3,
          done: true,
          completed_at: '2026-11-26T00:00:00Z',
          client_read_at: '2026-11-26T05:00:00Z',
        },
      ],
    };

    render(
      <WorkspaceView
        isStaff={false}
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="roadmap"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[recurringRequest]}
        isRequestsLoading={false}
        selectedRequest={recurringRequest}
        messages={[]}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        onAddRoadmapItem={vi.fn()}
        onMarkRoadmapItemsRead={onMarkRoadmapItemsRead}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
      />
    );

    // Review flow dihapus dan Tambah Fitur tetap hidup
    expect(screen.queryByText('Hasil Pengerjaan Siap Direview')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Setujui Hasil' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Revisi' })).toBeNull();
    expect(screen.getByRole('button', { name: /Tambah Fitur/i })).toBeTruthy();

    // Fitur selesai belum dibaca tampil di atas dengan badge Baru Selesai & tombol Tandai Dibaca
    expect(screen.getByText('Baru Selesai')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tandai Dibaca' }));
    expect(onMarkRoadmapItemsRead).toHaveBeenCalledWith('req-1', ['done-unread']);

    // Fitur selesai yang sudah dibaca masuk ke disclosure Riwayat Fitur Selesai (tertutup default)
    expect(screen.getByText('Riwayat Fitur Selesai (1)')).toBeTruthy();
  });

  it('menampilkan pratinjau file pada modal Deliver Source Code dan menghapus polling di useWorkspaceChat', () => {
    render(
      <WorkspaceView
        isStaff={true}
        selectedOrgId="org-1"
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="roadmap"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[baseRequest]}
        isRequestsLoading={false}
        selectedRequest={baseRequest}
        activeSlotLimit={2}
        planName="Growth"
        messages={[]}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        onDeliverSourceCode={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Deliver Source Code/i }));
    expect(screen.getByRole('heading', { name: /Deliver Source Code:/i })).toBeTruthy();

    const archiveFile = new File(['zip-bytes'], 'portal-v1.zip', { type: 'application/zip' });
    const fileInput = document.querySelector('input[accept=".zip,.tar.gz,.gz,.pdf"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [archiveFile] } });
    expect(screen.getByText('portal-v1.zip')).toBeTruthy();

    const chatHookSource = fs.readFileSync(
      path.resolve(__dirname, '../../hooks/useWorkspaceChat.ts'),
      'utf-8'
    );
    expect(chatHookSource.includes('refetchInterval')).toBe(false);
  });

  it('memfokuskan workspace pada Daftar Fitur, menyediakan rail collapse Chat, serta infinite scroll & info retensi chat', () => {
    const onLoadOlderMessages = vi.fn();
    const sampleMsgs: WorkspaceMessage[] = [
      {
        id: 'm1',
        org_id: 'org-1',
        channel: 'req:req-1',
        request_ref: 'req-1',
        request_title_snapshot: 'Marketplace / E-Commerce',
        sender_id: 'u-client',
        sender_name: 'Budi Klien',
        sender_role: 'client',
        body: 'Pesan terbaru',
        created_at: '2026-11-27T01:00:00Z',
      },
    ];

    const { rerender } = render(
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
        messages={sampleMsgs}
        hasMoreMessages={true}
        onLoadOlderMessages={onLoadOlderMessages}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
      />
    );

    const grid = screen.getByTestId('workspace-split-grid');
    expect(grid.getAttribute('data-chat-collapsed')).toBe('false');

    const loadOlderBtn = screen.getByRole('button', { name: /Muat pesan terdahulu/i });
    fireEvent.click(loadOlderBtn);
    expect(onLoadOlderMessages).toHaveBeenCalledTimes(1);

    rerender(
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
        messages={sampleMsgs}
        hasMoreMessages={false}
        onLoadOlderMessages={onLoadOlderMessages}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
      />
    );
    expect(screen.getByText(/maksimal 90 hari atau 500 pesan terbaru/i)).toBeTruthy();

    const toggleBtn = screen.getByRole('button', { name: 'Tutup Chat' });
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
    expect(toggleBtn.getAttribute('aria-controls')).toBe('ws-chat-panel');

    fireEvent.click(toggleBtn);
    expect(grid.getAttribute('data-chat-collapsed')).toBe('true');

    const reopenBtn = screen.getByRole('button', { name: 'Buka Chat' });
    expect(reopenBtn.getAttribute('aria-expanded')).toBe('false');

    const chatPane = document.getElementById('ws-chat-panel');
    expect(chatPane?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText('Daftar Fitur (0/2)')).toBeTruthy();

    fireEvent.click(reopenBtn);
    expect(grid.getAttribute('data-chat-collapsed')).toBe('false');
    expect(chatPane?.getAttribute('aria-hidden')).toBeNull();
  });

  it('menyimpan preferensi collapse chat di localStorage dan otomatis expand saat ada pesan baru masuk', () => {
    window.localStorage.setItem('gilabs.workspace.chatCollapsed', 'true');
    const initialMsgs: WorkspaceMessage[] = [
      {
        id: 'm1',
        org_id: 'org-1',
        channel: 'req:req-1',
        request_ref: 'req-1',
        request_title_snapshot: 'Marketplace / E-Commerce',
        sender_id: 'u-client',
        sender_name: 'Budi Klien',
        sender_role: 'client',
        body: 'Pesan awal',
        created_at: '2026-11-27T01:00:00Z',
      },
    ];

    const { rerender } = render(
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
        messages={initialMsgs}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
      />
    );

    // Memuat preferensi collapsed=true dari localStorage tanpa auto-expand pada load awal
    const grid = screen.getByTestId('workspace-split-grid');
    expect(grid.getAttribute('data-chat-collapsed')).toBe('true');

    // Saat pesan baru masuk, chat otomatis expand dan localStorage ikut terbarui ke "false"
    const updatedMsgs: WorkspaceMessage[] = [
      ...initialMsgs,
      {
        id: 'm2',
        org_id: 'org-1',
        channel: 'req:req-1',
        request_ref: 'req-1',
        request_title_snapshot: 'Marketplace / E-Commerce',
        sender_id: 'u-staff',
        sender_name: 'Rina FDE',
        sender_role: 'staff',
        body: 'Update progres baru dari developer',
        created_at: '2026-11-27T01:05:00Z',
      },
    ];

    rerender(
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
        messages={updatedMsgs}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
      />
    );

    expect(grid.getAttribute('data-chat-collapsed')).toBe('false');
    expect(window.localStorage.getItem('gilabs.workspace.chatCollapsed')).toBe('false');

    // Klik Tutup Chat menyimpan boolean "true" ke localStorage
    fireEvent.click(screen.getByRole('button', { name: 'Tutup Chat' }));
    expect(grid.getAttribute('data-chat-collapsed')).toBe('true');
    expect(window.localStorage.getItem('gilabs.workspace.chatCollapsed')).toBe('true');
  });

  it('menampilkan shortcut Asset di header workspace, link Hasil Konsultasi, serta pratinjau PDF/gambar dan catatan permanen saat file kedaluwarsa', () => {
    const consultReq: WorkspaceRequestSummary = {
      ...baseRequest,
      origin: 'consultation',
      consultation_id: 'con-99',
      reference_media: [
        {
          asset_id: 'img-1',
          original_name: 'wireframe.webp',
          mime_type: 'image/webp',
          size_bytes: 10240,
          group_label: 'Tangkapan layar proses',
          expires_at: '2099-01-01T00:00:00Z',
          db_purge_at: '2099-06-01T00:00:00Z',
        },
        {
          asset_id: 'pdf-1',
          original_name: 'sop-kasir.pdf',
          mime_type: 'application/pdf',
          size_bytes: 20480,
          group_label: 'Dokumen SOP & laporan',
          expires_at: '2099-01-01T00:00:00Z',
          db_purge_at: '2099-06-01T00:00:00Z',
        },
        {
          asset_id: 'exp-1',
          original_name: 'lampiran-lama.pdf',
          mime_type: 'application/pdf',
          size_bytes: 5120,
          group_label: 'Contoh data',
          expires_at: '2020-01-01T00:00:00Z',
          db_purge_at: '2020-06-01T00:00:00Z',
        },
      ],
    };

    const { rerender } = render(
      <WorkspaceView
        isStaff={true}
        selectedOrgId="org-1"
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="roadmap"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[consultReq]}
        isRequestsLoading={false}
        selectedRequest={consultReq}
        messages={[]}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
      />
    );

    // Staff shortcut points to /assets?org=org-1&request=req-1
    const staffAssetShortcut = screen.getByRole('link', { name: /^Asset/i });
    expect(staffAssetShortcut.getAttribute('href')).toBe('/assets?org=org-1&request=req-1');

    // Clickable Hasil Konsultasi link and Masalah Awal Klien button to consultation detail
    const consultLink = screen.getByRole('link', { name: 'Hasil Konsultasi' });
    expect(consultLink.getAttribute('href')).toBe('/consultations/con-99');
    const masalahAwalLink = screen.getByRole('link', { name: /Masalah Awal Klien/i });
    expect(masalahAwalLink.getAttribute('href')).toBe('/consultations/con-99');

    // Active image, active PDF, and permanent text record for expired file
    expect(screen.getByAltText('wireframe.webp').getAttribute('src')).toBe(
      '/api/v1/staff/assets/img-1/content'
    );
    expect(screen.getByText('sop-kasir.pdf')).toBeTruthy();
    expect(screen.getByText('lampiran-lama.pdf')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Buka di Asset →' }).getAttribute('href')).toBe(
      '/assets?org=org-1&request=req-1'
    );

    // Client view omits ?org= query param
    rerender(
      <WorkspaceView
        isStaff={false}
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="roadmap"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[consultReq]}
        isRequestsLoading={false}
        selectedRequest={consultReq}
        messages={[]}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
      />
    );
    const clientAssetShortcut = screen.getByRole('link', { name: /^Asset/i });
    expect(clientAssetShortcut.getAttribute('href')).toBe('/assets?request=req-1');
  });

  it('menampilkan header diskusi ramah pengguna baru, kartu media kedaluwarsa minimal dalam grid, dan CTA deploy jelas saat project selesai', () => {
    const onRequestDeploy = vi.fn();
    const doneReq: WorkspaceRequestSummary = {
      ...baseRequest,
      status: 'done',
      reference_media: [
        {
          asset_id: 'exp-1',
          original_name: 'form-dialog.webp',
          mime_type: 'image/webp',
          size_bytes: 0,
          group_label: 'Lampiran Konsultasi',
          expires_at: '2026-01-01T00:00:00Z',
        },
      ],
    };

    render(
      <WorkspaceView
        isStaff={false}
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="roadmap"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[doneReq]}
        isRequestsLoading={false}
        selectedRequest={doneReq}
        messages={[]}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        onRequestDeploy={onRequestDeploy}
        onOpenApps={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
      />
    );

    expect(screen.getByText('Diskusi dengan Developer')).toBeTruthy();
    expect(screen.getByPlaceholderText('Tulis pesan atau tempel gambar untuk developer...')).toBeTruthy();

    const expiredFileEl = screen.getByText('form-dialog.webp');
    const expiredCard = expiredFileEl.closest('.rounded-xl');
    expect(expiredCard?.className).not.toContain('sm:col-span-3');
    expect(screen.getByText(/Dihapus otomatis/i)).toBeTruthy();

    const deployCta = screen.getByRole('button', { name: /Ya, Deploy/i });
    fireEvent.click(deployCta);
    expect(onRequestDeploy).toHaveBeenCalledTimes(1);
  });

  it('hides preview and download buttons for PDF reference media marked deleted even with future expires_at', () => {
    const reqWithDeletedPdf: WorkspaceRequestSummary = {
      ...baseRequest,
      reference_media: [
        {
          asset_id: 'deleted-pdf-1',
          original_name: 'KTP_n_NPWP.pdf',
          mime_type: 'application/pdf',
          size_bytes: 7500000,
          group_label: 'Lampiran Konsultasi',
          status: 'deleted',
          expires_at: '2099-12-29T00:00:00Z',
          db_purge_at: '2100-06-01T00:00:00Z',
        },
      ],
    };

    render(
      <WorkspaceView
        isStaff={false}
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="roadmap"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[reqWithDeletedPdf]}
        isRequestsLoading={false}
        selectedRequest={reqWithDeletedPdf}
        messages={[]}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
      />
    );

    expect(screen.getByText('KTP_n_NPWP.pdf')).toBeTruthy();
    expect(screen.getByText('Berkas sudah dihapus')).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Pratinjau/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /Unduh KTP_n_NPWP\.pdf/i })).toBeNull();
  });

  it('menampilkan tautan Google Drive yang dapat dibuka langsung oleh klien dan developer', () => {
    const driveUrl = 'https://drive.google.com/drive/folders/ref-client-01';
    const reqWithDrive: WorkspaceRequestSummary = {
      ...baseRequest,
      reference_media: [
        {
          asset_id: '',
          external_url: driveUrl,
          original_name: 'Tautan Google Drive',
          mime_type: 'text/uri-list',
          size_bytes: 0,
          group_label: 'Google Drive',
          status: 'active',
          expires_at: '',
          db_purge_at: '',
        },
      ],
    };

    const { rerender } = render(
      <WorkspaceView
        isStaff={false}
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="roadmap"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[reqWithDrive]}
        isRequestsLoading={false}
        selectedRequest={reqWithDrive}
        messages={[]}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
      />
    );

    const clientDriveLink = screen.getByRole('link', { name: /Buka Drive/i }) as HTMLAnchorElement;
    expect(clientDriveLink.href).toBe(driveUrl);
    expect(clientDriveLink.target).toBe('_blank');

    rerender(
      <WorkspaceView
        isStaff={true}
        selectedOrgId="org-1"
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="roadmap"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[reqWithDrive]}
        isRequestsLoading={false}
        selectedRequest={reqWithDrive}
        messages={[]}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
      />
    );

    const devDriveLink = screen.getByRole('link', { name: /Buka Drive/i }) as HTMLAnchorElement;
    expect(devDriveLink.href).toBe(driveUrl);
    expect(devDriveLink.target).toBe('_blank');
  });

  it('menjaga urutan hooks konsisten saat transisi dari isRequestsLoading=true ke selectedRequest terisi', () => {
    const commonProps = {
      isStaff: false,
      activeChannel: 'req:req-1',
      onSelectChannel: vi.fn(),
      mobilePane: 'roadmap' as const,
      onSelectMobilePane: vi.fn(),
      threads: [],
      messages: [],
      isLoadingMessages: false,
      isMessagesError: false,
      onRetryMessages: vi.fn(),
      onSendMessage: vi.fn(),
      isSending: false,
      streamStatus: 'connected' as const,
      onCreateRequest: vi.fn(),
      activeSlotLimit: 2,
      planName: 'Growth',
    };

    const { rerender } = render(
      <WorkspaceView
        {...commonProps}
        requests={[]}
        isRequestsLoading={true}
        selectedRequest={null}
      />
    );

    rerender(
      <WorkspaceView
        {...commonProps}
        requests={[baseRequest]}
        isRequestsLoading={false}
        selectedRequest={baseRequest}
      />
    );

    expect(screen.getByText('Prioritas: Normal')).toBeTruthy();
    expect(screen.getByText('Gaya: Clay')).toBeTruthy();
  });

  it('menangkap penolakan onUpdateRoadmap tanpa unhandled rejection dan tetap menampilkan pesan roadmapError', async () => {
    const onUpdateRoadmap = vi
      .fn()
      .mockRejectedValue(new Error('Data project telah diperbarui. Muat ulang halaman sebelum menyimpan perubahan.'));

    render(
      <WorkspaceView
        isStaff={true}
        selectedOrgId="org-1"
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
        onUpdateRoadmap={onUpdateRoadmap}
        roadmapError="Data project telah diperbarui. Muat ulang halaman sebelum menyimpan perubahan."
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /1\. Katalog Produk/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Jadwal' }));

    await Promise.resolve();
    expect(onUpdateRoadmap).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText('Data project telah diperbarui. Muat ulang halaman sebelum menyimpan perubahan.')
    ).toBeTruthy();
  });
});

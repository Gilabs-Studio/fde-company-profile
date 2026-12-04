// @vitest-environment jsdom
import * as React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ClientMaintenanceView } from '../ClientMaintenanceView';
import { StaffMaintenanceView } from '../StaffMaintenanceView';
import { AppDetailView } from '../AppDetailView';
import { ClientAppReportView } from '../ClientAppReportView';
import { StaffAppTicketsInbox } from '../StaffAppTicketsInbox';
import { RequestDeployModal } from '../RequestDeployModal';
import { NumericInput } from '@/components/ui/numeric-input';
import { computeComplexityRecommendation } from '../../utils/pricing';
import type { ClientApp, ClientDeployRequest, ServerItem, StaffApp, StaffDeployRequest } from '../../types/maintenance.types';

afterEach(() => {
  cleanup();
});

const sampleClientApps: ClientApp[] = [
  {
    id: 'app-1',
    org_id: 'org-1',
    name: 'Portal Kasir Nusantara',
    app_url: 'https://kasir.nusantara.id',
    hosting_type: 'gilabs',
    tier: 'standard',
    monthly_price_idr: 4500000,
    third_party_cost_idr: 0,
    included_hours: 6,
    used_hours: 2,
    current_version: 'v1.4.0',
    health_status: 'healthy',
    uptime_status: 'up',
    security_updates_month: 3,
    last_security_update_at: '2026-11-20T08:00:00Z',
    last_deployed_at: '2026-11-18T08:00:00Z',
    ssl_expires_at: '2027-06-01',
    domain_expires_at: '2027-08-01',
    status: 'active',
    recent_updates: [
      {
        id: 'log-1',
        org_id: 'org-1',
        app_id: 'app-1',
        kind: 'security',
        version_label: 'v1.4.0',
        summary: 'Pembaruan paket keamanan dan sertifikat TLS.',
        actor_name: 'Engineer GiLabs',
        created_at: '2026-11-20T08:00:00Z',
      },
    ],
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-20T08:00:00Z',
  },
];

const sampleQuotedDeploy: ClientDeployRequest = {
  id: 'dep-1',
  org_id: 'org-1',
  app_name: 'ERP Gudang',
  hosting_type: 'gilabs',
  domain: 'erp.nusantara.id',
  quoted_tier: 'business',
  setup_fee_idr: 3500000,
  monthly_price_idr: 9500000,
  third_party_est_idr: 500000,
  included_hours: 12,
  status: 'quoted',
  created_at: '2026-11-25T00:00:00Z',
  updated_at: '2026-11-25T00:00:00Z',
};

describe('MaintenanceViews', () => {
  it('merender tampilan klien lean tanpa metrik/search/filter, link Lapor/Ubah valid, dan pricing Tier 0..4', () => {
    const onApproveQuote = vi.fn();
    render(
      <ClientMaintenanceView
        apps={sampleClientApps}
        deployRequests={[sampleQuotedDeploy]}
        canApproveQuotes
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onOpenRequestDeploy={vi.fn()}
        onApproveQuote={onApproveQuote}
        onCancelDeploy={vi.fn()}
        onPayInvoice={vi.fn()}
      />
    );

    expect(screen.getByText('Portal Kasir Nusantara')).toBeTruthy();
    expect(screen.getAllByText('3 pembaruan keamanan diterapkan bulan ini').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/CVE-/i)).toBeNull();
    // Lean UI: no search box or status filter pills
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.queryByPlaceholderText(/Cari/i)).toBeNull();

    // Direct declarative navigation links (bug fix verification)
    const detailLink = screen.getByRole('link', { name: 'Detail' });
    expect(detailLink.getAttribute('href')).toBe('/apps/app-1');

    const issueLink = screen.getByRole('link', { name: 'Lapor Masalah' });
    expect(issueLink.getAttribute('href')).toBe('/apps/app-1/report?kind=bug');

    const changeLink = screen.getByRole('link', { name: 'Minta Ubah' });
    expect(changeLink.getAttribute('href')).toBe('/apps/app-1/report?kind=improvement');

    fireEvent.click(screen.getByRole('tab', { name: /Pengajuan/i }));
    const approveBtn = screen.getByRole('button', { name: 'Setujui' });
    fireEvent.click(approveBtn);
    expect(onApproveQuote).toHaveBeenCalledWith('dep-1');

    fireEvent.click(screen.getByRole('tab', { name: /Paket/i }));
    expect(screen.getByText('Tier 0')).toBeTruthy();
    expect(screen.getByText('Static / Perpanjangan Tahunan')).toBeTruthy();
    expect(screen.getByText('Khusus Static')).toBeTruthy();
    expect(screen.getByText(/Rp\s*450\.000\s*-\s*Rp\s*1\.500\.000/i)).toBeTruthy();
    expect(screen.getByText(/\/ tahun/i)).toBeTruthy();

    // Enforce <= 2 words across all rendered buttons
    for (const btn of screen.getAllByRole('button')) {
      const words = (btn.textContent || '').trim().split(/\s+/).filter(Boolean);
      expect(words.length).toBeLessThanOrEqual(2);
    }
  });

  it('memformat angka NumericInput dengan pemisah ribuan titik dan merender timeline detail aplikasi', () => {
    const onValueChange = vi.fn();
    render(<NumericInput aria-label="Tarif Bulanan" value={1500000} onValueChange={onValueChange} />);
    const numEl = screen.getByLabelText('Tarif Bulanan') as HTMLInputElement;
    expect(numEl.value).toBe('1.500.000');
    fireEvent.change(numEl, { target: { value: '2.500.000' } });
    expect(onValueChange).toHaveBeenCalledWith(2500000);

    const onLoadMore = vi.fn();
    render(
      <AppDetailView
        app={sampleClientApps[0]}
        isStaff={false}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        updates={[
          {
            id: 'log-feat',
            org_id: 'org-1',
            app_id: 'app-1',
            kind: 'feature',
            version_label: 'v1.5.0',
            summary: 'Penambahan fitur ekspor laporan PDF.',
            actor_name: 'Engineer GiLabs',
            created_at: '2026-11-28T08:00:00Z',
          },
          ...sampleClientApps[0].recent_updates,
        ]}
        totalUpdates={12}
        hasMoreUpdates
        onLoadMoreUpdates={onLoadMore}
      />
    );
    expect(screen.getByLabelText('Riwayat Pemeliharaan & Rilis')).toBeTruthy();
    expect(screen.getByText('Masalah & Perubahan')).toBeTruthy();
    expect(screen.getAllByText('Fitur Baru').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Pembaruan paket keamanan/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Muat Lagi' }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    cleanup();

    const onResolve = vi.fn();
    render(
      <>
        <ClientAppReportView
          app={sampleClientApps[0]}
          initialKind="bug"
          isLoading={false}
          isError={false}
          onRetry={vi.fn()}
          onUploadMedia={vi.fn()}
          onSubmit={vi.fn()}
        />
        <StaffAppTicketsInbox
          tickets={[
            {
              id: 'tkt-1',
              org_id: 'org-1',
              app_id: 'app-1',
              app_name_snapshot: 'Portal Kasir Nusantara',
              org_name_snapshot: 'PT Nusantara',
              kind: 'bug',
              title: 'Tombol cetak tidak merespons',
              description: 'Terjadi di Safari iOS',
              attachments: [],
              status: 'open',
              reporter_name: 'Pemilik',
              created_at: '2026-11-28T08:00:00Z',
              updated_at: '2026-11-28T08:00:00Z',
            },
          ]}
          onResolve={onResolve}
        />
      </>
    );
    expect(screen.getByText('Lampiran Media (Opsional)')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Selesaikan' }));
    expect(onResolve).toHaveBeenCalledTimes(1);
  });

  it('merender tab inventaris, pengajuan, dan server VPS staf serta menghitung skor kompleksitas', () => {
    const onTabChange = vi.fn();
    const staffApps: StaffApp[] = [
      {
        ...sampleClientApps[0],
        org_name_snapshot: 'PT Nusantara',
        server_id: 'srv-1',
        server_name: 'prod-jkt-01',
        server_ip: '103.10.20.30',
        repo_url: 'github.com/gilabs/kasir',
        stack: 'Next.js · Go',
        latest_version: 'v1.4.1',
        last_backup_at: '2026-11-26T00:00:00Z',
        notes: '',
      },
    ];
    const staffDeploys: StaffDeployRequest[] = [
      {
        ...sampleQuotedDeploy,
        org_name_snapshot: 'PT Nusantara',
        assessment: {
          module_level: '3_5',
          integration_level: '1_2',
          sensitive_data: true,
          user_scale: 'medium',
          uptime_need: 'extended',
        },
        ready_backup: true,
        ready_monitoring: true,
        ready_security: true,
        ready_docs: true,
      },
    ];
    const servers: ServerItem[] = [
      {
        id: 'srv-1',
        name: 'prod-jkt-01',
        provider: 'Biznet Gio',
        region: 'Jakarta',
        ip_address: '103.10.20.30',
        vcpu: 4,
        ram_gb: 8,
        disk_gb: 120,
        os_info: 'Ubuntu 24.04',
        monthly_cost_idr: 450000,
        status: 'healthy',
        notes: '',
        apps_count: 1,
        hosted_apps: [{ id: 'app-1', name: 'Portal Kasir Nusantara', org_name: 'PT Nusantara', health_status: 'healthy' }],
        created_at: '2026-11-01T00:00:00Z',
        updated_at: '2026-11-01T00:00:00Z',
      },
    ];

    render(
      <StaffMaintenanceView
        activeTab="servers"
        onTabChange={onTabChange}
        apps={staffApps}
        deploys={staffDeploys}
        servers={servers}
        appSearch=""
        onAppSearchChange={vi.fn()}
        healthFilter="all"
        onHealthFilterChange={vi.fn()}
        serverSearch=""
        onServerSearchChange={vi.fn()}
        isLoadingApps={false}
        isErrorApps={false}
        onRetryApps={vi.fn()}
        isLoadingDeploys={false}
        isErrorDeploys={false}
        onRetryDeploys={vi.fn()}
        isLoadingServers={false}
        isErrorServers={false}
        onRetryServers={vi.fn()}
        onOpenAddApp={vi.fn()}
        onEditApp={vi.fn()}
        onOpenLogUpdate={vi.fn()}
        onOpenReviewDeploy={vi.fn()}
        onOpenAddServer={vi.fn()}
        onEditServer={vi.fn()}
        onDeleteServer={vi.fn()}
      />
    );

    expect(screen.getAllByText('prod-jkt-01').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('1 aplikasi').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Portal Kasir Nusantara').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('tab', { name: /Inventaris/i }));
    expect(onTabChange).toHaveBeenCalledWith('apps');

    const critical = computeComplexityRecommendation({
      module_level: '6_plus',
      integration_level: '3_plus',
      sensitive_data: true,
      user_scale: 'large',
      uptime_need: 'high',
    });
    expect(critical.recommendedTier).toBe('critical');
    expect(critical.score).toBe(13);
  });

  it('menampilkan 1 field dropdown Nama Aplikasi berisi project/aplikasi + Lainnya yang memunculkan input baru', () => {
    render(
      <RequestDeployModal
        isOpen={true}
        onClose={vi.fn()}
        activeProjects={[{ id: 'req-1', title: 'Marketing PAge' }]}
        onSubmit={vi.fn()}
      />
    );

    const dropdown = screen.getByLabelText(/Nama Aplikasi/i) as HTMLSelectElement;
    // 1 project + 1 opsi Lainnya = 2 opsi
    expect(dropdown.options.length).toBe(2);
    expect(dropdown.options[0].text).toBe('Marketing PAge');
    expect(dropdown.options[1].text).toBe('Lainnya');

    // Saat project terpilih, tidak ada input teks tambahan
    expect(screen.queryByLabelText('Nama aplikasi baru')).toBeNull();

    // Pilih Lainnya -> input teks baru muncul
    fireEvent.change(dropdown, { target: { value: '__other__' } });
    const customInput = screen.getByLabelText('Nama aplikasi baru') as HTMLInputElement;
    expect(customInput).toBeTruthy();
    fireEvent.change(customInput, { target: { value: 'Aplikasi Custom Baru' } });
    expect(customInput.value).toBe('Aplikasi Custom Baru');
  });
});

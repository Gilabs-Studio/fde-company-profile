// @vitest-environment jsdom
import * as React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ClientMaintenanceView } from '../ClientMaintenanceView';
import { StaffMaintenanceView } from '../StaffMaintenanceView';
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
  it('merender tampilan klien ramah non-teknis tanpa CVE mentah dan tombol <= 2 kata', () => {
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
        onReportIssue={vi.fn()}
        onRequestChange={vi.fn()}
      />
    );

    expect(screen.getByText('Portal Kasir Nusantara')).toBeTruthy();
    expect(screen.getAllByText('3 pembaruan keamanan diterapkan bulan ini').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/CVE-/i)).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: /Pengajuan/i }));
    const approveBtn = screen.getByRole('button', { name: 'Setujui' });
    fireEvent.click(approveBtn);
    expect(onApproveQuote).toHaveBeenCalledWith('dep-1');

    fireEvent.click(screen.getByRole('tab', { name: /Paket/i }));
    expect(screen.getByText('Statis')).toBeTruthy();
    expect(screen.getByText('Khusus Static')).toBeTruthy();
    expect(screen.getByText(/\/ tahun/i)).toBeTruthy();

    // Enforce <= 2 words across all rendered buttons
    for (const btn of screen.getAllByRole('button')) {
      const words = (btn.textContent || '').trim().split(/\s+/).filter(Boolean);
      expect(words.length).toBeLessThanOrEqual(2);
    }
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
});

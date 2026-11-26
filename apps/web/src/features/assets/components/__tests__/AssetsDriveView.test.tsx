// @vitest-environment jsdom
import * as React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { AssetsDriveView } from '../AssetsDriveView';
import { AssetPreviewModal } from '../AssetPreviewModal';
import type { AssetItem, AssetStorageSummary } from '../../types/assets.types';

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

const futureDate = new Date(Date.now() + 25 * 86_400_000).toISOString();
const dbPurgeFuture = new Date(Date.now() + 170 * 86_400_000).toISOString();
const pastDate = new Date(Date.now() - 2 * 86_400_000).toISOString();

const sampleAssets: AssetItem[] = [
  {
    id: 'asset-1',
    org_id: 'org-1',
    org_name_snapshot: 'PT Nusantara',
    request_ref: 'req-1',
    request_title_snapshot: 'Portal Booking',
    category: 'source_code',
    version_label: 'v1.0.0',
    note: 'Source code build awal',
    original_name: 'portal-booking-v1.0.0.zip',
    mime_type: 'application/zip',
    size_bytes: 2_048_000,
    original_size_bytes: 2_048_000,
    uploaded_by_id: 'staff-1',
    uploaded_by_name: 'FDE Engineer',
    uploaded_by_role: 'staff',
    status: 'active',
    expires_at: futureDate,
    db_purge_at: dbPurgeFuture,
    created_at: new Date().toISOString(),
  },
  {
    id: 'asset-2',
    org_id: 'org-1',
    org_name_snapshot: 'PT Nusantara',
    request_ref: 'req-1',
    request_title_snapshot: 'Portal Booking',
    category: 'feature_proof',
    note: 'Bukti selesai checkout',
    original_name: 'checkout-proof.webp',
    mime_type: 'image/webp',
    size_bytes: 0,
    original_size_bytes: 512_000,
    uploaded_by_id: 'staff-1',
    uploaded_by_name: 'FDE Engineer',
    uploaded_by_role: 'staff',
    status: 'expired',
    expires_at: pastDate,
    purged_at: pastDate,
    db_purge_at: dbPurgeFuture,
    created_at: pastDate,
  },
];

const sampleSummary: AssetStorageSummary = {
  policy: {
    media_retention_days: 30,
    source_retention_days: 90,
    db_retention_days: 180,
  },
  cloud_storage: {
    provider: 'cloudflare_r2',
    object_count: 14,
    total_bytes: 12_500_000,
  },
  active_bytes: 2_048_000,
  saved_bytes: 512_000,
  total_count: 2,
  active_count: 1,
  expired_count: 1,
  counts_by_category: { source_code: 1, feature_proof: 1, client_reference: 0 },
  bytes_by_category: { source_code: 2_048_000, feature_proof: 0, client_reference: 0 },
  org_folders: [
    {
      key: 'org-1',
      label: 'PT Nusantara',
      org_id: 'org-1',
      org_status: 'active',
      item_count: 2,
      total_bytes: 2_048_000,
    },
    {
      key: 'org-2',
      label: 'PT Lama Nonaktif',
      org_id: 'org-2',
      org_status: 'suspended',
      item_count: 0,
      total_bytes: 0,
    },
  ],
  project_folders: [
    {
      key: 'req-1',
      label: 'Portal Booking',
      org_id: 'org-1',
      request_ref: 'req-1',
      item_count: 2,
      total_bytes: 2_048_000,
    },
  ],
};

describe('AssetsDriveView Structured Split Layout', () => {
  it('menampilkan seluruh asset secara default di kanan dengan panel scope klien & filter keaktifan di kiri', () => {
    const onSelectOrgId = vi.fn();
    const onCategoryFilterChange = vi.fn();
    const onOpenUploadModal = vi.fn();

    render(
      <AssetsDriveView
        isStaff={true}
        assets={sampleAssets}
        total={2}
        page={1}
        perPage={20}
        summary={sampleSummary}
        clientFolders={[
          { org_id: 'org-1', label: 'PT Nusantara', is_active: true, item_count: 2, total_bytes: 2_048_000 },
          { org_id: 'org-2', label: 'PT Lama Nonaktif', is_active: false, item_count: 0, total_bytes: 0 },
        ]}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        viewMode="list"
        onViewModeChange={vi.fn()}
        selectedOrgId=""
        onSelectOrgId={onSelectOrgId}
        selectedRequestRef=""
        onSelectRequestRef={vi.fn()}
        categoryFilter="all"
        onCategoryFilterChange={onCategoryFilterChange}
        statusFilter="all"
        onStatusFilterChange={vi.fn()}
        searchQuery=""
        onSearchQueryChange={vi.fn()}
        onPageChange={vi.fn()}
        onOpenUploadModal={onOpenUploadModal}
        onSelectAsset={vi.fn()}
        getContentUrl={(id) => `/api/v1/staff/assets/${id}/content`}
      />
    );

    expect(screen.getByRole('heading', { name: 'Master Asset' })).toBeTruthy();
    expect(screen.getByText(/Cloudflare R2 11.9 MB \(14 objek\)/i)).toBeTruthy();

    // Semua file langsung tampil di tabel default tanpa harus klik folder dulu
    expect(screen.getByText('portal-booking-v1.0.0')).toBeTruthy();
    expect(screen.getByText('.zip')).toBeTruthy();

    // Filter keaktifan menyaring panel klien kiri
    fireEvent.click(screen.getByRole('button', { name: 'Aktif' }));
    expect(screen.queryByText('PT Lama Nonaktif')).toBeNull();

    // Klik scope klien kiri memfilter tabel ke klien tsb
    fireEvent.click(screen.getByRole('button', { name: /PT Nusantara/i }));
    expect(onSelectOrgId).toHaveBeenCalledWith('org-1');

    // Klik kartu metrik Source Code memfilter kategori tanpa dropdown duplikat
    fireEvent.click(screen.getByRole('button', { name: /Source Code.*90h/i }));
    expect(onCategoryFilterChange).toHaveBeenCalledWith('source_code');

    fireEvent.click(screen.getByRole('button', { name: /Deliver Source Code/i }));
    expect(onOpenUploadModal).toHaveBeenCalledWith('source_code');
  });

  it('merender SVG khusus ketika asset sudah terhapus otomatis pada preview modal', () => {
    render(
      <AssetPreviewModal
        asset={sampleAssets[1]}
        isStaff={false}
        contentUrl="/api/v1/assets/asset-2/content"
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText(/Media dihapus otomatis dari storage\./i)).toBeTruthy();
    expect(screen.getByText(/Hapus DB:/i)).toBeTruthy();
  });
});

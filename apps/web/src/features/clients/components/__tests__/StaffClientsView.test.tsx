// @vitest-environment jsdom
import * as React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { StaffClientsListView } from '../StaffClientsListView';
import { StaffClientDetailView } from '../StaffClientDetailView';
import type { StaffClientDirectoryItem } from '../../types/clients.types';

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

const sampleClients: StaffClientDirectoryItem[] = [
  {
    org_id: 'org-1',
    name: 'PT Nusantara',
    slug: 'pt-nusantara',
    org_status: 'active',
    active_slot_limit: 2,
    subscription_status: 'active',
    plan_name: 'Growth',
    price_idr: 7700000,
    days_remaining: 18,
    period_start: '2026-11-01T00:00:00Z',
    period_end: '2026-12-01T00:00:00Z',
    created_at: '2026-10-15T00:00:00Z',
  },
];

describe('StaffClientsListView & StaffClientDetailView', () => {
  it('merender daftar klien 2-kolom dengan metrik atas, panel status kiri, dan tabel kanan', () => {
    const onActivityFilterChange = vi.fn();
    render(
      <StaffClientsListView
        clients={sampleClients}
        totalCount={1}
        activeCount={1}
        inactiveCount={0}
        page={1}
        perPage={20}
        activityFilter="all"
        searchQuery=""
        isLoading={false}
        isError={false}
        onActivityFilterChange={onActivityFilterChange}
        onSearchQueryChange={vi.fn()}
        onPageChange={vi.fn()}
        onRetry={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: 'Klien' })).toBeTruthy();
    expect(screen.getByText('PT Nusantara')).toBeTruthy();
    expect(screen.getByText('Growth · 2 slot')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Aktif 1/i }));
    expect(onActivityFilterChange).toHaveBeenCalledWith('active');
  });

  it('merender detail klien dalam tata letak 2-kolom (Workspace Project & Asset kiri, Detail Organisasi & Tim kanan)', () => {
    render(
      <StaffClientDetailView
        client={sampleClients[0]}
        members={[
          {
            id: 'mem-1',
            user_id: 'u-1',
            org_id: 'org-1',
            role: 'client_owner',
            created_at: '2026-10-15T00:00:00Z',
            user: { id: 'u-1', name: 'Budi Owner', email: 'budi@nusantara.id' },
          },
        ]}
        invites={[]}
        projects={[
          {
            id: 'req-1',
            request_number: 1,
            title: 'Portal Customer',
            status: 'active',
            priority: 'high',
            ui_style: 'modern',
            color_theme: 'blue',
            roadmap_done: 2,
            roadmap_total: 5,
          },
          {
            id: 'req-2',
            request_number: 2,
            title: 'Company Profile',
            status: 'planned',
            priority: 'normal',
            ui_style: 'clean',
            color_theme: 'emerald',
            roadmap_done: 4,
            roadmap_total: 4,
          },
        ]}
        todaySlotSummary={{
          used: 1,
          limit: 2,
          remaining: 1,
          isFull: false,
          isOverLimit: false,
          activeFeatures: [
            {
              projectId: 'req-1',
              projectTitle: 'Portal Customer',
              featureId: 'f-1',
              featureTitle: 'Checkout',
            },
          ],
        }}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        assetsSlot={<div>Slot Asset PT Nusantara</div>}
      />
    );

    expect(screen.getByRole('heading', { name: 'Detail Organisasi' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Workspace Project' })).toBeTruthy();
    expect(screen.getByText('2 slot aktif')).toBeTruthy();
    expect(screen.getByText(/Slot hari ini: 1\/2/)).toBeTruthy();
    expect(screen.getByText('1 dari 2 selesai')).toBeTruthy();
    expect(screen.getByText('Prioritas: Tinggi')).toBeTruthy();
    expect(screen.getByText('Gaya: Modern')).toBeTruthy();
    expect(screen.getByText('Selesai')).toBeTruthy();
    expect(screen.getByText('Budi Owner')).toBeTruthy();
    const projectLink = screen.getByRole('link', { name: /Prioritas #1/i });
    expect(projectLink.getAttribute('href')).toBe('/workspace?request=req-1&org=org-1');
    expect(screen.getByText('Slot Asset PT Nusantara')).toBeTruthy();
  });
});

// @vitest-environment jsdom
import * as React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { FeatureGanttMini } from '../FeatureGanttMini';
import type { WorkspaceRoadmapItem } from '../../types/workspace.types';

afterEach(() => {
  cleanup();
});

const todayISO = new Date().toISOString().slice(0, 10);

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

describe('FeatureGanttMini', () => {
  it('merender baris fitur dan mendukung geser tanggal lewat tombol -1h / +1h', () => {
    const startA = todayISO;
    const endA = addDays(todayISO, 2);
    const items: WorkspaceRoadmapItem[] = [
      {
        id: 'f1',
        title: 'Hero Interaktif',
        kind: 'feature',
        description: 'Hero dengan animasi ringan',
        priority_order: 1,
        done: false,
        start_date: startA,
        end_date: endA,
      },
      {
        id: 'f2',
        title: 'Form Katalog',
        kind: 'integration',
        priority_order: 2,
        done: false,
      },
    ];

    const onUpdateItems = vi.fn();
    render(
      <FeatureGanttMini
        items={items}
        canEdit={true}
        onUpdateItems={onUpdateItems}
      />
    );

    expect(screen.getByText('1. Hero Interaktif')).toBeTruthy();
    expect(screen.getByText('2. Form Katalog')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Geser maju 1 hari Hero Interaktif' }));
    expect(onUpdateItems).toHaveBeenCalledTimes(1);
    const nextItems = onUpdateItems.mock.calls[0][0] as WorkspaceRoadmapItem[];
    expect(nextItems[0].start_date).toBe(addDays(startA, 1));
    expect(nextItems[0].end_date).toBe(addDays(endA, 1));
  });

  it('memungkinkan dev menjadwalkan fitur yang belum bertanggal lewat tombol Jadwalkan', () => {
    const items: WorkspaceRoadmapItem[] = [
      {
        id: 'f-unscheduled',
        title: 'Integrasi WhatsApp',
        kind: 'integration',
        priority_order: 1,
        done: false,
      },
    ];
    const onUpdateItems = vi.fn();
    render(
      <FeatureGanttMini
        items={items}
        projectStartDate={todayISO}
        canEdit={true}
        onUpdateItems={onUpdateItems}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Jadwalkan' }));
    expect(onUpdateItems).toHaveBeenCalledTimes(1);
    const nextItems = onUpdateItems.mock.calls[0][0] as WorkspaceRoadmapItem[];
    expect(nextItems[0].start_date).toBe(todayISO);
    expect(nextItems[0].end_date).toBe(addDays(todayISO, 2));
  });

  it('tidak memasukkan fitur yang belum dijadwalkan ke tabel timeline Gantt meski project punya tanggal target', () => {
    const items: WorkspaceRoadmapItem[] = [
      {
        id: 'f-unscheduled',
        title: 'Fitur Belum Dijadwalkan',
        kind: 'feature',
        description: '',
        priority_order: 1,
        done: false,
      },
    ];

    render(
      <FeatureGanttMini
        items={items}
        projectStartDate={todayISO}
        projectEndDate={addDays(todayISO, 4)}
        canEdit={false}
        onUpdateItems={vi.fn()}
      />
    );

    expect(screen.getByText('Belum ada fitur yang dijadwalkan pada timeline.')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText(/Fitur Belum Dijadwalkan/)).toBeNull();
  });

  it('menghitung slot harian lintas project dan tetap fleksibel saat melebihi batas paket', () => {
    const start = todayISO;
    const end = addDays(todayISO, 1);
    const items: WorkspaceRoadmapItem[] = [
      {
        id: 'f1',
        title: 'Fitur A1',
        kind: 'feature',
        priority_order: 1,
        done: false,
        start_date: start,
        end_date: end,
      },
      {
        id: 'f2',
        title: 'Fitur A2',
        kind: 'feature',
        priority_order: 2,
        done: false,
        start_date: start,
        end_date: end,
      },
    ];
    const otherProjects = [
      {
        id: 'proj-b',
        title: 'Project B',
        status: 'active',
        roadmap_items: [
          {
            id: 'b1',
            title: 'Fitur B1',
            done: false,
            start_date: start,
            end_date: end,
          },
        ],
      },
    ];

    const onUpdateItems = vi.fn();
    render(
      <FeatureGanttMini
        items={items}
        slotLimit={2}
        planName="Growth"
        currentProjectId="proj-a"
        currentProjectTitle="Project A"
        otherProjects={otherProjects}
        canEdit={true}
        onUpdateItems={onUpdateItems}
      />
    );

    expect(screen.getByText(/Slot hari ini: 3\/2/)).toBeTruthy();
    expect(screen.getByText('Slot / hari')).toBeTruthy();
    expect(screen.getAllByText('3/2').length).toBeGreaterThanOrEqual(2);

    // Tetap fleksibel dan tidak memblokir perubahan jadwal
    fireEvent.click(screen.getByRole('button', { name: 'Geser maju 1 hari Fitur A1' }));
    expect(onUpdateItems).toHaveBeenCalledTimes(1);
  });
});

import { describe, it, expect } from 'vitest';
import { computeDailySlotUsage, computeTodaySlotSummary } from '../slotCapacity';

describe('slotCapacity helpers', () => {
  it('computes daily cross-project slot usage ignoring done and cancelled items', () => {
    const projects = [
      {
        id: 'p1',
        title: 'Project A',
        status: 'active',
        roadmap_items: [
          {
            id: 'f1',
            title: 'Auth',
            done: false,
            start_date: '2026-12-07',
            end_date: '2026-12-09',
          },
          {
            id: 'f2',
            title: 'Done Feature',
            done: true,
            start_date: '2026-12-07',
            end_date: '2026-12-09',
          },
        ],
      },
      {
        id: 'p2',
        title: 'Project B',
        status: 'planned',
        roadmap_items: [
          {
            id: 'f3',
            title: 'Checkout',
            done: false,
            start_date: '2026-12-08',
            end_date: '2026-12-10',
          },
          {
            id: 'f4',
            title: 'Reporting',
            done: false,
            start_date: '2026-12-08',
            end_date: '2026-12-08',
          },
        ],
      },
      {
        id: 'p-cancelled',
        title: 'Project Batal',
        status: 'cancelled',
        roadmap_items: [
          {
            id: 'fc',
            title: 'Ignored',
            done: false,
            start_date: '2026-12-08',
            end_date: '2026-12-08',
          },
        ],
      },
    ];

    const daily = computeDailySlotUsage(
      projects,
      ['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-11'],
      2
    );

    expect(daily['2026-12-07'].used).toBe(1);
    expect(daily['2026-12-07'].remaining).toBe(1);
    expect(daily['2026-12-07'].isFull).toBe(false);
    expect(daily['2026-12-07'].isOverLimit).toBe(false);

    expect(daily['2026-12-08'].used).toBe(3);
    expect(daily['2026-12-08'].remaining).toBe(0);
    expect(daily['2026-12-08'].isOverLimit).toBe(true);
    expect(daily['2026-12-08'].features.map((f) => f.featureTitle)).toEqual([
      'Auth',
      'Checkout',
      'Reporting',
    ]);

    expect(daily['2026-12-10'].used).toBe(1);
    expect(daily['2026-12-11'].used).toBe(0);
  });

  it('computes today slot summary combining scheduled today and in_progress without double-counting', () => {
    const projects = [
      {
        id: 'p1',
        title: 'Project A',
        status: 'active',
        roadmap_items: [
          {
            id: 'f1',
            title: 'Scheduled & In Progress',
            status: 'in_progress',
            done: false,
            start_date: '2026-12-06',
            end_date: '2026-12-08',
          },
          {
            id: 'f2',
            title: 'Unscheduled In Progress',
            status: 'in_progress',
            done: false,
          },
        ],
      },
    ];

    const summary = computeTodaySlotSummary(projects, 2, '2026-12-07');
    expect(summary.used).toBe(2);
    expect(summary.limit).toBe(2);
    expect(summary.remaining).toBe(0);
    expect(summary.isFull).toBe(true);
    expect(summary.isOverLimit).toBe(false);
  });
});

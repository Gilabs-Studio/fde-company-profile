import { describe, it, expect } from 'vitest';
import { createReleaseSchema, updateReleaseSchema } from './releases.schema';

describe('releases.schema', () => {
  it('validates correct createReleaseSchema values', () => {
    const valid = {
      title: 'Rilis Minggu 48',
      summary: 'Ringkasan fitur dan perbaikan bug mingguan',
      period_start: '2026-11-01',
      period_end: '2026-11-07',
      items: [
        {
          title_snapshot: 'Fitur Autentikasi MFA',
          kind: 'feature',
          request_ref: 'REQ-123',
          note: 'Dukungan TOTP autentikator',
          sort_order: 1,
        },
      ],
    };

    const res = createReleaseSchema.safeParse(valid);
    expect(res.success).toBe(true);
  });

  it('rejects empty title', () => {
    const invalid = {
      title: '   ',
      summary: '',
      period_start: '2026-11-01',
      period_end: '2026-11-07',
      items: [],
    };

    const res = createReleaseSchema.safeParse(invalid);
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0].message).toBe('Judul catatan rilis wajib diisi.');
    }
  });

  it('rejects when period_start is after period_end', () => {
    const invalid = {
      title: 'Rilis Invalid Period',
      summary: '',
      period_start: '2026-11-10',
      period_end: '2026-11-05',
      items: [],
    };

    const res = createReleaseSchema.safeParse(invalid);
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0].message).toContain('Tanggal mulai rilis tidak boleh lebih lambat');
    }
  });

  it('rejects invalid item kind', () => {
    const invalid = {
      title: 'Rilis Invalid Kind',
      summary: '',
      period_start: '2026-11-01',
      period_end: '2026-11-07',
      items: [
        {
          title_snapshot: 'Test item',
          kind: 'unknown_kind',
        },
      ],
    };

    const res = createReleaseSchema.safeParse(invalid);
    expect(res.success).toBe(false);
  });

  it('validates updateReleaseSchema with partial fields', () => {
    const partial = {
      summary: 'Hanya update summary',
    };

    const res = updateReleaseSchema.safeParse(partial);
    expect(res.success).toBe(true);
  });
});

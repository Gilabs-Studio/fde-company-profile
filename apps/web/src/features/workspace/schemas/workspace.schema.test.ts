import { describe, it, expect } from 'vitest';
import { workspaceMessageSchema } from './workspace.schema';

describe('Workspace Schemas (Zod)', () => {
  it('menerima pesan live chat yang valid', () => {
    const res = workspaceMessageSchema.safeParse({
      channel: 'req:123',
      request_ref: '123',
      request_title_snapshot: 'ERP Gudang',
      body: 'Halo tim, fitur stok gudang bisa diprioritaskan minggu ini?',
    });
    expect(res.success).toBe(true);
  });

  it('menolak pesan kosong atau spasi saja', () => {
    const res = workspaceMessageSchema.safeParse({
      channel: 'general',
      body: '   ',
    });
    expect(res.success).toBe(false);
  });
});

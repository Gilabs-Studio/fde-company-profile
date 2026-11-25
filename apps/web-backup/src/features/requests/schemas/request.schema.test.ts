import { describe, it, expect } from 'vitest';
import {
  createRequestSchema,
  revisionNotesSchema,
  commentSchema,
} from './request.schema';

describe('Request Schemas (Zod)', () => {
  describe('createRequestSchema', () => {
    it('memvalidasi input request yang lengkap dan benar', () => {
      const valid = {
        title: 'Fitur Export CSV Laporan',
        description: 'Menambahkan tombol export file CSV untuk ringkasan invoice.',
        acceptance_criteria: 'File CSV terunduh dalam format UTF-8',
        kind: 'feature',
        priority: 'high',
      };
      const res = createRequestSchema.safeParse(valid);
      expect(res.success).toBe(true);
    });

    it('menolak judul yang kurang dari 3 karakter', () => {
      const invalid = {
        title: 'AB',
        description: 'Deskripsi panjang yang memenuhi kriteria validasi.',
        kind: 'bug',
      };
      const res = createRequestSchema.safeParse(invalid);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.flatten().fieldErrors.title?.[0]).toContain('minimal 3');
      }
    });

    it('menolak deskripsi yang kurang dari 10 karakter', () => {
      const invalid = {
        title: 'Judul Valid',
        description: 'Pendek',
        kind: 'improvement',
      };
      const res = createRequestSchema.safeParse(invalid);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.flatten().fieldErrors.description?.[0]).toContain('minimal 10');
      }
    });

    it('menolak kind yang tidak terdaftar', () => {
      const invalid = {
        title: 'Judul Valid',
        description: 'Deskripsi panjang yang memenuhi kriteria validasi.',
        kind: 'unsupported_kind',
      };
      const res = createRequestSchema.safeParse(invalid);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.flatten().fieldErrors.kind?.[0]).toContain('jenis request yang valid');
      }
    });

    it('mengisi priority default normal jika tidak diberikan', () => {
      const payload = {
        title: 'Judul Valid',
        description: 'Deskripsi panjang yang memenuhi kriteria validasi.',
        kind: 'question',
      };
      const res = createRequestSchema.safeParse(payload);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.priority).toBe('normal');
      }
    });
  });

  describe('revisionNotesSchema', () => {
    it('menerima catatan revisi valid minimal 5 karakter', () => {
      const res = revisionNotesSchema.safeParse({
        notes: 'Tolong perbaiki kontras warna.',
      });
      expect(res.success).toBe(true);
    });

    it('menolak catatan revisi kosong atau kurang dari 5 karakter', () => {
      const res = revisionNotesSchema.safeParse({ notes: 'fix' });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.flatten().fieldErrors.notes?.[0]).toContain('minimal 5');
      }
    });
  });

  describe('commentSchema', () => {
    it('menerima komentar valid', () => {
      const res = commentSchema.safeParse({ body: 'Sudah ditest dan oke.' });
      expect(res.success).toBe(true);
    });

    it('menolak komentar kosong', () => {
      const res = commentSchema.safeParse({ body: '   ' });
      expect(res.success).toBe(false);
    });
  });
});

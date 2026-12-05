import { describe, it, expect } from 'vitest';
import {
  createRequestSchema,
  confirmEstimateSchema,
  isValidGoogleDriveUrl,
  referenceMediaItemSchema,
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

    it('mengisi priority, ui_style, dan color_theme default jika tidak diberikan', () => {
      const payload = {
        title: 'Judul Valid',
        description: 'Deskripsi panjang yang memenuhi kriteria validasi.',
        kind: 'question',
      };
      const res = createRequestSchema.safeParse(payload);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.priority).toBe('normal');
        expect(res.data.ui_style).toBe('normal');
        expect(res.data.color_theme).toBe('obsidian');
      }
    });

    it('menerima color_theme hex custom #RRGGBB', () => {
      const customHex = `${String.fromCharCode(35)}0f766e`;
      const valid = {
        title: 'Judul Valid',
        description: 'Deskripsi panjang yang memenuhi kriteria validasi.',
        kind: 'feature',
        ui_style: 'clean',
        color_theme: customHex,
      };
      const res = createRequestSchema.safeParse(valid);
      expect(res.success).toBe(true);
    });

    it('menerima gaya UI glassmorphic, clay, custom dan palet 3 warna serta roadmap_items awal', () => {
      const hexA = `${String.fromCharCode(35)}0f172a`;
      const hexB = `${String.fromCharCode(35)}1e293b`;
      const hexC = `${String.fromCharCode(35)}38bdf8`;
      const valid = {
        title: 'Landing Page',
        description: 'Halaman utama perusahaan dengan katalog layanan interaktif.',
        ui_style: 'custom',
        ui_style_note: 'Nuansa editorial bersih dengan glass card lembut',
        color_theme: hexA,
        secondary_color: hexB,
        accent_color: hexC,
        roadmap_items: [
          {
            title: 'Hero & CTA Interaktif',
            kind: 'feature',
            description: 'Animasi halus dengan form konsultasi cepat',
            priority_order: 1,
          },
        ],
      };
      const res = createRequestSchema.safeParse(valid);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.kind).toBe('feature');
        expect(res.data.ui_style).toBe('custom');
        expect(res.data.roadmap_items).toHaveLength(1);
        expect(res.data.roadmap_items[0].kind).toBe('feature');
      }
    });

    it('menolak ui_style dan color_theme yang tidak terdaftar', () => {
      const invalid = {
        title: 'Judul Valid',
        description: 'Deskripsi panjang yang memenuhi kriteria validasi.',
        kind: 'feature',
        ui_style: 'retro',
        color_theme: 'neon',
      };
      const res = createRequestSchema.safeParse(invalid);
      expect(res.success).toBe(false);
    });
  });

  describe('confirmEstimateSchema', () => {
    it('menerima konfirmasi estimasi developer beserta prioritas fitur', () => {
      const res = confirmEstimateSchema.safeParse({
        estimated_duration: 'Estimasi 3 bulan (bertahap sesuai 1 slot)',
        developer_note: 'Modul dipecah menjadi fase prioritas.',
        roadmap_items: [{ id: '', title: 'Master Produk', priority_order: 1, done: false }],
        auto_plan: true,
      });
      expect(res.success).toBe(true);
    });

    it('menolak estimasi waktu kosong ketika tanggal tidak diisi', () => {
      const res = confirmEstimateSchema.safeParse({
        estimated_duration: '',
      });
      expect(res.success).toBe(false);
    });

    it('menerima rentang tanggal target_start_date dan target_end_date tanpa teks manual', () => {
      const res = confirmEstimateSchema.safeParse({
        target_start_date: '2026-12-01',
        target_end_date: '2026-12-10',
        auto_plan: true,
      });
      expect(res.success).toBe(true);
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

  describe('Google Drive reference media validation', () => {
    it('menerima URL Google Drive & Docs HTTPS dan menolak domain lain', () => {
      expect(
        isValidGoogleDriveUrl('https://drive.google.com/drive/folders/abc123')
      ).toBe(true);
      expect(
        isValidGoogleDriveUrl('https://docs.google.com/document/d/xyz/edit')
      ).toBe(true);
      expect(isValidGoogleDriveUrl('http://drive.google.com/file/d/1')).toBe(false);
      expect(isValidGoogleDriveUrl('https://evil.com/drive.google.com')).toBe(false);
      expect(isValidGoogleDriveUrl('javascript:alert(1)')).toBe(false);
    });

    it('menerima referenceMediaItemSchema dengan external_url Google Drive tanpa asset_id', () => {
      const parsed = referenceMediaItemSchema.safeParse({
        asset_id: '',
        external_url: 'https://drive.google.com/file/d/123/view',
        original_name: 'Tautan Google Drive',
        mime_type: 'text/uri-list',
        size_bytes: 0,
      });
      expect(parsed.success).toBe(true);
    });
  });
});

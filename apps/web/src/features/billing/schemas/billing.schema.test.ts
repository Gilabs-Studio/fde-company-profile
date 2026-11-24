import { describe, it, expect } from 'vitest';
import {
  assignPlanSchema,
  createInvoiceSchema,
  rejectPaymentSchema,
  uploadPaymentProofSchema,
  MAX_FILE_SIZE,
} from './billing.schema';

describe('billing.schema', () => {
  describe('assignPlanSchema', () => {
    it('accepts valid plan_id', () => {
      const result = assignPlanSchema.safeParse({ plan_id: 'plan_123' });
      expect(result.success).toBe(true);
    });

    it('rejects empty plan_id', () => {
      const result = assignPlanSchema.safeParse({ plan_id: '' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('Pilih paket');
      }
    });
  });

  describe('createInvoiceSchema', () => {
    it('accepts valid invoice data with items', () => {
      const result = createInvoiceSchema.safeParse({
        period_start: '2026-01-01',
        period_end: '2026-01-31',
        due_date: '2026-01-10',
        items: [
          { description: 'Langganan Growth (Januari 2026)', qty: 1, unit_price: 15000000 },
        ],
      });
      expect(result.success).toBe(true);
    });

    it('rejects empty items array', () => {
      const result = createInvoiceSchema.safeParse({
        period_start: '2026-01-01',
        period_end: '2026-01-31',
        due_date: '2026-01-10',
        items: [],
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('minimal satu item');
      }
    });

    it('rejects item with negative price or zero qty', () => {
      const result = createInvoiceSchema.safeParse({
        period_start: '2026-01-01',
        period_end: '2026-01-31',
        due_date: '2026-01-10',
        items: [
          { description: 'Item 1', qty: 0, unit_price: -100 },
        ],
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.length).toBeGreaterThanOrEqual(2);
      }
    });
  });

  describe('rejectPaymentSchema', () => {
    it('accepts detailed rejection note', () => {
      const result = rejectPaymentSchema.safeParse({
        review_note: 'Bukti transfer buram dan tidak terbaca jelas',
      });
      expect(result.success).toBe(true);
    });

    it('rejects note shorter than 5 chars', () => {
      const result = rejectPaymentSchema.safeParse({ review_note: 'bad' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('minimal 5 karakter');
      }
    });

    it('rejects whitespace-only note', () => {
      const result = rejectPaymentSchema.safeParse({ review_note: '     ' });
      expect(result.success).toBe(false);
    });
  });

  describe('uploadPaymentProofSchema', () => {
    it('validates file size within 5MB limit and valid type', () => {
      const fakeFile = new File(['content'], 'proof.png', { type: 'image/png' });
      const result = uploadPaymentProofSchema.safeParse({ file: fakeFile });
      expect(result.success).toBe(true);
    });

    it('rejects invalid file type', () => {
      const fakeFile = new File(['content'], 'script.exe', { type: 'application/x-msdownload' });
      const result = uploadPaymentProofSchema.safeParse({ file: fakeFile });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('PNG, JPG, JPEG, atau PDF');
      }
    });

    it('rejects file larger than 5MB', () => {
      const largeContent = new Uint8Array(MAX_FILE_SIZE + 1024);
      const fakeFile = new File([largeContent], 'heavy.png', { type: 'image/png' });
      const result = uploadPaymentProofSchema.safeParse({ file: fakeFile });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('5 MB');
      }
    });
  });
});

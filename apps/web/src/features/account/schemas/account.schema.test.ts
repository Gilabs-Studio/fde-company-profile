import { describe, it, expect } from 'vitest';
import {
  profileSchema,
  changePasswordSchema,
  organizationSchema,
} from './account.schema';

describe('Account Validation Schemas', () => {
  describe('profileSchema', () => {
    it('should validate non-empty name and valid whatsapp', () => {
      const res = profileSchema.safeParse({ name: 'Ahmad Dahlan', whatsapp: '081234567890' });
      expect(res.success).toBe(true);
    });

    it('should reject invalid whatsapp format', () => {
      const res = profileSchema.safeParse({ name: 'Ahmad Dahlan', whatsapp: 'abc123' });
      expect(res.success).toBe(false);
    });

    it('should reject empty or whitespace name', () => {
      const res = profileSchema.safeParse({ name: '   ' });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0].message).toBe('Nama lengkap wajib diisi (minimal 2 karakter).');
      }
    });
  });

  describe('changePasswordSchema', () => {
    it('should validate current password and new password matching confirmation', () => {
      const res = changePasswordSchema.safeParse({
        current_password: 'OldPassword123!',
        new_password: 'NewPassword1234!',
        confirm_password: 'NewPassword1234!',
      });
      expect(res.success).toBe(true);
    });

    it('should reject short new password', () => {
      const res = changePasswordSchema.safeParse({
        current_password: 'OldPassword123!',
        new_password: 'short',
        confirm_password: 'short',
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0].message).toBe('Kata sandi baru minimal 10 karakter.');
      }
    });

    it('should reject mismatched confirm password', () => {
      const res = changePasswordSchema.safeParse({
        current_password: 'OldPassword123!',
        new_password: 'NewPassword1234!',
        confirm_password: 'OtherPassword1234!',
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0].message).toBe('Konfirmasi kata sandi baru tidak cocok.');
      }
    });
  });

  describe('organizationSchema', () => {
    it('should validate organization name >= 2 chars', () => {
      const res = organizationSchema.safeParse({ name: 'PT Maju Bersama' });
      expect(res.success).toBe(true);
    });

    it('should reject organization name shorter than 2 chars', () => {
      const res = organizationSchema.safeParse({ name: 'A' });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0].message).toBe('Nama usaha wajib diisi (minimal 2 karakter).');
      }
    });
  });
});

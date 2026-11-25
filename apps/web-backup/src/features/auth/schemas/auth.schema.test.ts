import { describe, it, expect } from 'vitest';
import {
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  acceptInviteSchema,
} from './auth.schema';

describe('Auth Validation Schemas', () => {
  describe('loginSchema', () => {
    it('should validate valid email and password', () => {
      const result = loginSchema.safeParse({
        email: 'user@example.com',
        password: 'ValidPassword123!',
      });
      expect(result.success).toBe(true);
    });

    it('should reject invalid email format with Indonesian message', () => {
      const result = loginSchema.safeParse({
        email: 'notanemail',
        password: 'ValidPassword123!',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Format alamat email tidak valid.');
      }
    });

    it('should reject empty password with Indonesian message', () => {
      const result = loginSchema.safeParse({
        email: 'user@example.com',
        password: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Kata sandi wajib diisi.');
      }
    });
  });

  describe('forgotPasswordSchema', () => {
    it('should accept valid email', () => {
      const result = forgotPasswordSchema.safeParse({ email: 'hello@gilabs.id' });
      expect(result.success).toBe(true);
    });

    it('should reject empty or invalid email', () => {
      const empty = forgotPasswordSchema.safeParse({ email: '' });
      expect(empty.success).toBe(false);
      const invalid = forgotPasswordSchema.safeParse({ email: 'bad' });
      expect(invalid.success).toBe(false);
    });
  });

  describe('resetPasswordSchema', () => {
    it('should validate password >= 10 chars matching confirmation', () => {
      const result = resetPasswordSchema.safeParse({
        new_password: 'Password1234!',
        confirm_password: 'Password1234!',
      });
      expect(result.success).toBe(true);
    });

    it('should reject passwords shorter than 10 characters', () => {
      const result = resetPasswordSchema.safeParse({
        new_password: 'short',
        confirm_password: 'short',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Kata sandi baru minimal 10 karakter.');
      }
    });

    it('should reject mismatched passwords', () => {
      const result = resetPasswordSchema.safeParse({
        new_password: 'Password1234!',
        confirm_password: 'DifferentPassword1234!',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Konfirmasi kata sandi tidak cocok.');
      }
    });
  });

  describe('acceptInviteSchema', () => {
    it('should validate name, password >= 10 and matching confirmation', () => {
      const result = acceptInviteSchema.safeParse({
        name: 'Budi Santoso',
        password: 'Password1234!',
        confirm_password: 'Password1234!',
      });
      expect(result.success).toBe(true);
    });

    it('should reject blank name', () => {
      const result = acceptInviteSchema.safeParse({
        name: '   ',
        password: 'Password1234!',
        confirm_password: 'Password1234!',
      });
      expect(result.success).toBe(false);
    });
  });
});

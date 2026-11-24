import { describe, it, expect } from 'vitest';
import {
  inviteMemberSchema,
  updateRoleSchema,
} from './team.schema';

describe('Team Validation Schemas', () => {
  describe('inviteMemberSchema', () => {
    it('should validate valid email and allowed roles', () => {
      const res1 = inviteMemberSchema.safeParse({
        email: 'colleague@example.com',
        role: 'client_member',
      });
      expect(res1.success).toBe(true);

      const res2 = inviteMemberSchema.safeParse({
        email: 'colleague@example.com',
        role: 'client_owner',
      });
      expect(res2.success).toBe(true);
    });

    it('should reject invalid role', () => {
      const res = inviteMemberSchema.safeParse({
        email: 'colleague@example.com',
        role: 'admin',
      });
      expect(res.success).toBe(false);
    });

    it('should reject invalid email', () => {
      const res = inviteMemberSchema.safeParse({
        email: 'not-an-email',
        role: 'client_member',
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0].message).toBe('Format alamat email tidak valid.');
      }
    });
  });

  describe('updateRoleSchema', () => {
    it('should accept client_owner and client_member', () => {
      expect(updateRoleSchema.safeParse({ role: 'client_owner' }).success).toBe(true);
      expect(updateRoleSchema.safeParse({ role: 'client_member' }).success).toBe(true);
    });

    it('should reject unauthorized roles', () => {
      expect(updateRoleSchema.safeParse({ role: 'staff_admin' }).success).toBe(false);
    });
  });
});

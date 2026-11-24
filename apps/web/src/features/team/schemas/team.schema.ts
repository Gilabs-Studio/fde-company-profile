import { z } from 'zod';

export const inviteMemberSchema = z.object({
  email: z
    .string()
    .min(1, 'Email wajib diisi.')
    .email('Format alamat email tidak valid.'),
  role: z.enum(['client_owner', 'client_member'], {
    errorMap: () => ({ message: 'Peran harus berupa client_owner atau client_member.' }),
  }),
});

export type InviteMemberSchema = z.infer<typeof inviteMemberSchema>;

export const updateRoleSchema = z.object({
  role: z.enum(['client_owner', 'client_member'], {
    errorMap: () => ({ message: 'Peran harus berupa client_owner atau client_member.' }),
  }),
});

export type UpdateRoleSchema = z.infer<typeof updateRoleSchema>;

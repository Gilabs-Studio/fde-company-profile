import { z } from 'zod';

const WHATSAPP_CLEAN_REGEX = /^(?:\+[1-9]\d{8,14}|0\d{8,13}|62\d{8,13}|8\d{7,12})$/;

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama lengkap wajib diisi (minimal 2 karakter).'),
  whatsapp: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || WHATSAPP_CLEAN_REGEX.test(val.replace(/[\s().-]/g, '')), {
      message: 'Format nomor WhatsApp tidak valid (contoh: 081234567890).',
    }),
});

export type ProfileSchema = z.infer<typeof profileSchema>;

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, 'Kata sandi lama wajib diisi.'),
    new_password: z.string().min(10, 'Kata sandi baru minimal 10 karakter.'),
    confirm_password: z.string().min(1, 'Konfirmasi kata sandi baru wajib diisi.'),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: 'Konfirmasi kata sandi baru tidak cocok.',
    path: ['confirm_password'],
  });

export type ChangePasswordSchema = z.infer<typeof changePasswordSchema>;

export const organizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama usaha wajib diisi (minimal 2 karakter).'),
});

export type OrganizationSchema = z.infer<typeof organizationSchema>;

import { z } from "zod";

const WHATSAPP_CLEAN_REGEX = /^(?:\+[1-9]\d{8,14}|0\d{8,13}|62\d{8,13}|8\d{7,12})$/;

export function isValidWhatsAppNumber(raw: string): boolean {
  const cleaned = raw.trim().replace(/[\s().-]/g, "");
  return WHATSAPP_CLEAN_REGEX.test(cleaned);
}

export const whatsappRequiredSchema = z
  .string()
  .trim()
  .min(1, "Nomor WhatsApp wajib diisi agar dapat dihubungi.")
  .refine(isValidWhatsAppNumber, {
    message: "Format nomor WhatsApp tidak valid (contoh: 081234567890).",
  });

export const whatsappOptionalSchema = z
  .string()
  .trim()
  .optional()
  .refine((val) => !val || isValidWhatsAppNumber(val), {
    message: "Format nomor WhatsApp tidak valid (contoh: 081234567890).",
  });

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
  whatsapp: whatsappOptionalSchema,
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export type LoginSchema = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
  whatsapp: whatsappRequiredSchema,
  password: z.string().min(10, "Kata sandi minimal 10 karakter."),
});

export type RegisterSchema = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
});

export type ForgotPasswordSchema = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    new_password: z.string().min(10, "Kata sandi minimal 10 karakter."),
    confirm_password: z.string().min(1, "Konfirmasi kata sandi wajib diisi."),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirm_password"],
  });

export type ResetPasswordSchema = z.infer<typeof resetPasswordSchema>;

export const acceptInviteSchema = z
  .object({
    name: z.string().trim().min(2, "Nama minimal 2 karakter."),
    whatsapp: whatsappRequiredSchema,
    password: z.string().min(10, "Kata sandi minimal 10 karakter."),
    confirm_password: z.string().min(1, "Konfirmasi kata sandi wajib diisi."),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirm_password"],
  });

export type AcceptInviteSchema = z.infer<typeof acceptInviteSchema>;

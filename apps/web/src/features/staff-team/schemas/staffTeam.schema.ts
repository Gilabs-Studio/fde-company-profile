import { z } from "zod";

const WHATSAPP_REGEX = /^(?:\+?[1-9]\d{7,14}|0\d{8,13})$/;

function normalizeWhatsappInput(val: string): string {
  return val.replace(/[\s\-()]/g, "").trim();
}

export const staffRoleEnum = z.enum(["staff_engineer", "staff_admin"]);
export const staffStatusEnum = z.enum(["active", "suspended"]);

export const createStaffMemberSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(100, "Nama lengkap maksimal 100 karakter."),
  email: z
    .string()
    .trim()
    .min(1, "Alamat email wajib diisi.")
    .email("Format alamat email tidak valid."),
  whatsapp: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(
      (val) => {
        if (!val) return true;
        const normalized = normalizeWhatsappInput(val);
        return WHATSAPP_REGEX.test(normalized);
      },
      { message: "Format nomor WhatsApp tidak valid (contoh: 081234567890)." }
    ),
  staff_role: staffRoleEnum,
  password: z
    .string()
    .min(10, "Kata sandi minimal 10 karakter.")
    .max(128, "Kata sandi maksimal 128 karakter."),
  send_welcome_email: z.boolean().default(true),
});

export type CreateStaffMemberSchema = z.infer<typeof createStaffMemberSchema>;

export const updateStaffMemberSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(100, "Nama lengkap maksimal 100 karakter."),
  whatsapp: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(
      (val) => {
        if (!val) return true;
        const normalized = normalizeWhatsappInput(val);
        return WHATSAPP_REGEX.test(normalized);
      },
      { message: "Format nomor WhatsApp tidak valid (contoh: 081234567890)." }
    ),
  staff_role: staffRoleEnum,
  status: staffStatusEnum,
});

export type UpdateStaffMemberSchema = z.infer<typeof updateStaffMemberSchema>;

export const resetStaffPasswordSchema = z
  .object({
    mode: z.enum(["set", "email"]),
    new_password: z.string().optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (data.mode === "set") {
      if (!data.new_password || data.new_password.length < 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["new_password"],
          message: "Kata sandi baru minimal 10 karakter.",
        });
      }
    }
  });

export type ResetStaffPasswordSchema = z.infer<typeof resetStaffPasswordSchema>;

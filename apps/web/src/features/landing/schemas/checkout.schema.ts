import { z } from "zod";

const WHATSAPP_CLEAN_REGEX = /^(?:\+[1-9]\d{8,14}|0\d{8,13}|62\d{8,13}|8\d{7,12})$/;

export const checkoutGuestSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Masukkan alamat email yang valid."),
  whatsapp: z
    .string()
    .trim()
    .min(1, "Nomor WhatsApp wajib diisi agar dapat dihubungi.")
    .refine((val) => WHATSAPP_CLEAN_REGEX.test(val.replace(/[\s().-]/g, "")), {
      message: "Format nomor WhatsApp tidak valid (contoh: 081234567890).",
    }),
  password: z
    .string()
    .min(10, "Kata sandi minimal 10 karakter.")
    .max(128, "Kata sandi maksimal 128 karakter."),
  terms_accepted: z.literal(true, {
    errorMap: () => ({
      message: "Anda harus menyetujui syarat & ketentuan untuk melanjutkan.",
    }),
  }),
});

export type CheckoutGuestFormValues = z.infer<typeof checkoutGuestSchema>;

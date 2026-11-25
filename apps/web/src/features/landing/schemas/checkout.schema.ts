import { z } from "zod";

export const checkoutGuestSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Masukkan alamat email yang valid."),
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

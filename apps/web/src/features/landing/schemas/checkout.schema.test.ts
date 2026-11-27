import { describe, expect, it } from "vitest";
import { checkoutGuestSchema } from "./checkout.schema";

describe("checkoutGuestSchema", () => {
  const validPayload = {
    email: "budi@majubersama.id",
    whatsapp: "081234567890",
    password: "RahasiaSuper123!",
    terms_accepted: true as const,
  };

  it("menerima data checkout tamu yang valid", () => {
    const res = checkoutGuestSchema.safeParse(validPayload);
    expect(res.success).toBe(true);
  });

  it("menolak email tidak valid", () => {
    const res = checkoutGuestSchema.safeParse({
      ...validPayload,
      email: "bukan-email",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.flatten().fieldErrors.email?.[0]).toContain("email");
    }
  });

  it("menolak kata sandi kurang dari 10 karakter", () => {
    const res = checkoutGuestSchema.safeParse({
      ...validPayload,
      password: "short",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.flatten().fieldErrors.password?.[0]).toContain("10 karakter");
    }
  });

  it("menolak jika syarat dan ketentuan belum disetujui", () => {
    const res = checkoutGuestSchema.safeParse({
      ...validPayload,
      terms_accepted: false,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.flatten().fieldErrors.terms_accepted?.[0]).toContain("syarat & ketentuan");
    }
  });
});

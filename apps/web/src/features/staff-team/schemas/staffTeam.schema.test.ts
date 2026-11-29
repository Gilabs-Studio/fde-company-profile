import { describe, it, expect } from "vitest";
import {
  createStaffMemberSchema,
  updateStaffMemberSchema,
  resetStaffPasswordSchema,
} from "./staffTeam.schema";

describe("staffTeam.schema", () => {
  it("memvalidasi pendaftaran developer baru dengan benar", () => {
    const valid = createStaffMemberSchema.safeParse({
      name: "Raka Pratama",
      email: "raka@gilabs.id",
      whatsapp: "081234567890",
      staff_role: "staff_engineer",
      password: "PasswordKuat123!",
      send_welcome_email: true,
    });
    expect(valid.success).toBe(true);

    const badPass = createStaffMemberSchema.safeParse({
      name: "Raka Pratama",
      email: "raka@gilabs.id",
      whatsapp: "",
      staff_role: "staff_engineer",
      password: "short",
      send_welcome_email: false,
    });
    expect(badPass.success).toBe(false);

    const badWa = createStaffMemberSchema.safeParse({
      name: "Raka Pratama",
      email: "raka@gilabs.id",
      whatsapp: "abc",
      staff_role: "staff_engineer",
      password: "PasswordKuat123!",
      send_welcome_email: false,
    });
    expect(badWa.success).toBe(false);
  });

  it("memvalidasi pembaruan data staf dan reset kata sandi", () => {
    const validUpdate = updateStaffMemberSchema.safeParse({
      name: "Raka Senior",
      whatsapp: "+6281234567890",
      staff_role: "staff_admin",
      status: "active",
    });
    expect(validUpdate.success).toBe(true);

    const setModeShort = resetStaffPasswordSchema.safeParse({
      mode: "set",
      new_password: "123",
    });
    expect(setModeShort.success).toBe(false);

    const emailModeEmpty = resetStaffPasswordSchema.safeParse({
      mode: "email",
      new_password: "",
    });
    expect(emailModeEmpty.success).toBe(true);
  });
});

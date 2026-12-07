import { describe, expect, it } from "vitest";
import {
  getEffectiveInvoiceStatus,
  getInvoiceBadgeStatus,
  INVOICE_STATUS_LABELS,
} from "./invoiceStatus";

describe("invoiceStatus helpers", () => {
  const now = Date.parse("2026-12-07T03:00:00Z");

  it("marks overdue sent invoice as expired", () => {
    expect(
      getEffectiveInvoiceStatus(
        { status: "sent", due_date: "2026-12-04T03:00:00Z" },
        now
      )
    ).toBe("expired");
  });

  it("keeps non-overdue sent invoice as sent", () => {
    expect(
      getEffectiveInvoiceStatus(
        { status: "sent", due_date: "2026-12-10T03:00:00Z" },
        now
      )
    ).toBe("sent");
  });

  it("preserves paid, void, and expired statuses regardless of due_date", () => {
    expect(
      getEffectiveInvoiceStatus(
        { status: "paid", due_date: "2026-12-04T03:00:00Z" },
        now
      )
    ).toBe("paid");
    expect(
      getEffectiveInvoiceStatus(
        { status: "void", due_date: "2026-12-04T03:00:00Z" },
        now
      )
    ).toBe("void");
    expect(
      getEffectiveInvoiceStatus(
        { status: "expired", due_date: "2026-12-10T03:00:00Z" },
        now
      )
    ).toBe("expired");
  });

  it("maps expired status to expired badge and Indonesian label", () => {
    expect(getInvoiceBadgeStatus("expired")).toBe("expired");
    expect(INVOICE_STATUS_LABELS.expired).toBe("Kedaluwarsa");
  });
});

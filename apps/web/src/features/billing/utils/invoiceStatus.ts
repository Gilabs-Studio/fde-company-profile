import type { Invoice, InvoiceStatus } from "../types/billing.types";

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  paid: "Lunas",
  sent: "Menunggu Pembayaran",
  expired: "Kedaluwarsa",
  void: "Dibatalkan",
  draft: "Draf",
};

/**
 * Menentukan status efektif tagihan.
 * Jika status masih `sent` namun sudah melewati `due_date`, dianggap `expired`
 * agar UI tidak menampilkan status menunggu pembayaran atau tombol bayar yang sudah tidak berlaku.
 */
export function getEffectiveInvoiceStatus(
  invoice: Pick<Invoice, "status" | "due_date">,
  nowMs: number = Date.now()
): InvoiceStatus {
  if (invoice.status === "sent" && invoice.due_date) {
    const dueMs = new Date(invoice.due_date).getTime();
    if (!Number.isNaN(dueMs) && dueMs < nowMs) {
      return "expired";
    }
  }
  return invoice.status;
}

export function getInvoiceBadgeStatus(
  status: InvoiceStatus
): "active" | "cancelled" | "expired" | "pending" {
  switch (status) {
    case "paid":
      return "active";
    case "void":
      return "cancelled";
    case "expired":
      return "expired";
    default:
      return "pending";
  }
}

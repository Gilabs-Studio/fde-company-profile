import * as React from "react";
import { FileText, RotateCcw } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { formatDateID, formatIDR } from "@/shared/lib/format";
import type { Invoice } from "../types/billing.types";

export interface InvoiceListProps {
  invoices: Invoice[];
  isLoading: boolean;
  isError?: boolean;
  showHeading?: boolean;
  onRetry?: () => void;
  onSelectInvoice?: (invoice: Invoice) => void;
  onPayXendit?: (invoice: Invoice) => void;
  isPayingXendit?: boolean;
}

const INVOICE_STATUS_LABELS: Record<string, string> = {
  paid: "Lunas",
  sent: "Menunggu Pembayaran",
  void: "Dibatalkan",
  draft: "Draf",
};

export function InvoiceList({
  invoices,
  isLoading,
  isError = false,
  showHeading = false,
  onRetry,
  onSelectInvoice,
  onPayXendit,
  isPayingXendit = false,
}: InvoiceListProps) {
  return (
    <div className="space-y-4">
      {showHeading && (
        <h2 className="text-sm font-bold text-foreground">Riwayat Faktur</h2>
      )}

      {isLoading ? (
        <div className="space-y-3 pt-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : isError ? (
        <div className="py-12 text-center space-y-3 border-t border-border/50">
          <p className="text-xs text-destructive">Gagal memuat riwayat faktur.</p>
          {onRetry && (
            <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
              Coba Lagi
            </Button>
          )}
        </div>
      ) : invoices.length === 0 ? (
        <div className="py-8 border-t border-border/50">
          <EmptyState
            icon={<FileText className="h-6 w-6 text-muted-foreground" />}
            title="Belum ada riwayat tagihan"
            description="Faktur pembayaran langganan Anda akan tercatat secara otomatis di sini."
          />
        </div>
      ) : (
        <div className="border-t border-border/50 divide-y divide-border/50">
          {invoices.map((inv) => (
            <div
              key={inv.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 px-2 hover:bg-surface-raised/60 rounded-lg transition-colors"
            >
              <button
                type="button"
                onClick={() => onSelectInvoice?.(inv)}
                className="text-left space-y-0.5 flex-1 min-w-0 cursor-pointer"
              >
                <span className="text-xs font-mono font-semibold text-foreground block">
                  {inv.number}
                </span>
                <span className="text-xs text-muted-foreground block">
                  Periode {formatDateID(inv.period_start)} - {formatDateID(inv.period_end)} • Jatuh Tempo: {formatDateID(inv.due_date)}
                </span>
              </button>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <span className="text-xs font-bold font-mono text-foreground">
                  {formatIDR(inv.total)}
                </span>
                <StatusBadge
                  status={
                    inv.status === "paid"
                      ? "active"
                      : inv.status === "void"
                      ? "cancelled"
                      : "pending"
                  }
                  label={INVOICE_STATUS_LABELS[inv.status] || inv.status}
                />
                {inv.status === "sent" && onPayXendit && (
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    isLoading={isPayingXendit}
                    onClick={() => onPayXendit(inv)}
                    className="rounded-full min-h-[44px] sm:min-h-0"
                  >
                    Bayar via Xendit
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

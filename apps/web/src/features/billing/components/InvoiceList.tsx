import * as React from "react";
import { FileText } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import type { Invoice } from "../types/billing.types";

export interface InvoiceListProps {
  invoices: Invoice[];
  isLoading: boolean;
  onSelectInvoice?: (invoice: Invoice) => void;
}

export function InvoiceList({ invoices, isLoading, onSelectInvoice }: InvoiceListProps) {
  const formatIDR = (amount: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold text-foreground">Riwayat Faktur</h3>

      {isLoading ? (
        <div className="p-8 text-center text-xs text-muted-foreground animate-pulse">
          Memuat faktur...
        </div>
      ) : invoices.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6 text-muted-foreground" />}
          title="Belum ada faktur"
          description="Faktur pembayaran langganan Anda akan tercatat secara otomatis di sini."
        />
      ) : (
        <div className="space-y-2">
          {invoices.map((inv) => (
            <div
              key={inv.id}
              onClick={() => onSelectInvoice?.(inv)}
              className="flex items-center justify-between p-4 rounded-xl bg-card hover:bg-secondary/60 transition-colors cursor-pointer select-none"
            >
              <div className="space-y-0.5">
                <span className="text-xs font-mono font-semibold text-foreground">
                  {inv.number}
                </span>
                <p className="text-xs text-muted-foreground">Jatuh Tempo: {inv.due_date}</p>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-xs font-bold text-foreground">{formatIDR(inv.total)}</span>
                <StatusBadge status={inv.status === "paid" ? "active" : "pending"} label={inv.status === "paid" ? "Lunas" : "Menunggu"} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Field, FieldLabel, FieldDescription } from "@/components/ui/field";
import { FileUploadPreview } from "@/shared/ui/file-preview";
import { formatDateID, formatIDR } from "@/shared/lib/format";
import type { Invoice } from "../types/billing.types";

export interface InvoiceDetailModalProps {
  invoice: Invoice | null;
  onClose: () => void;
  onPayXendit: (invoice: Invoice) => void;
  isPayingXendit: boolean;
  onUploadProof: (invoiceId: string, file: File, amount: number) => Promise<unknown>;
  isUploadingProof: boolean;
}

export function InvoiceDetailModal({
  invoice,
  onClose,
  onPayXendit,
  isPayingXendit,
  onUploadProof,
  isUploadingProof,
}: InvoiceDetailModalProps) {
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);

  React.useEffect(() => {
    setSelectedFile(null);
  }, [invoice?.id]);

  if (!invoice) return null;

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    await onUploadProof(invoice.id, selectedFile, invoice.total);
    setSelectedFile(null);
    onClose();
  };

  return (
    <Modal
      isOpen={Boolean(invoice)}
      onClose={onClose}
      title={`Tagihan ${invoice.number}`}
      description={`Periode ${formatDateID(invoice.period_start)} s/d ${formatDateID(invoice.period_end)}`}
    >
      <div className="space-y-4 pt-1">
        <div className="flex items-center justify-between border-b border-border/40 pb-3">
          <div>
            <div className="text-xs text-muted-foreground">Total Tagihan</div>
            <div className="text-lg font-bold font-mono text-foreground">
              {formatIDR(invoice.total)}
            </div>
          </div>
          <StatusBadge
            status={invoice.status === "paid" ? "active" : "pending"}
            label={invoice.status === "paid" ? "Lunas" : invoice.status === "sent" ? "Menunggu" : invoice.status}
          />
        </div>

        {invoice.items && invoice.items.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-foreground">Rincian Item</div>
            <div className="divide-y divide-border/40 rounded-xl border border-border/40 overflow-hidden">
              {invoice.items.map((item) => (
                <div key={item.id} className="px-3 py-2 flex items-center justify-between text-xs">
                  <span className="text-foreground/90">
                    {item.description} ({item.qty}x)
                  </span>
                  <span className="font-mono text-foreground">{formatIDR(item.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {invoice.status === "sent" && (
          <div className="space-y-4 pt-2 border-t border-border/40">
            <Button
              type="button"
              variant="default"
              size="default"
              isLoading={isPayingXendit}
              onClick={() => onPayXendit(invoice)}
              className="w-full min-h-[44px]"
            >
              Bayar Instan via Xendit
            </Button>

            <form onSubmit={handleUpload} className="space-y-3 pt-2 border-t border-border/40">
              <Field>
                <FieldLabel htmlFor="proof-upload">Atau Unggah Bukti Transfer Manual</FieldLabel>
                <input
                  id="proof-upload"
                  type="file"
                  accept=".png,.jpg,.jpeg,.pdf"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-muted-foreground file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-secondary file:text-foreground hover:file:bg-accent cursor-pointer"
                />
                <FieldDescription>Format PNG, JPG, atau PDF maksimal 5 MB.</FieldDescription>
              </Field>
              <FileUploadPreview
                file={selectedFile}
                compact
                onRemove={() => setSelectedFile(null)}
              />
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                disabled={!selectedFile}
                isLoading={isUploadingProof}
              >
                Kirim Bukti Pembayaran
              </Button>
            </form>
          </div>
        )}
      </div>
    </Modal>
  );
}

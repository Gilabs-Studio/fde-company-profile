import * as React from 'react';
import type { Invoice, InvoiceStatus } from '../types/billing.types';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/shared/ui/table';
import { StatusPill } from '@/shared/ui/status-pill';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import { EmptyState } from '@/shared/ui/empty-state';
import { formatRupiah, formatDate } from '@/shared/lib/format';

export interface InvoiceListProps {
  invoices: Invoice[];
  isLoading: boolean;
  selectedStatus?: InvoiceStatus | 'all';
  onStatusChange?: (status: InvoiceStatus | 'all') => void;
  onViewInvoice: (invoice: Invoice) => void;
  onPayInvoice?: (invoice: Invoice) => void;
  onSendInvoice?: (invoice: Invoice) => void;
  onVoidInvoice?: (invoice: Invoice) => void;
  isStaff?: boolean;
}

const statusMap: Record<InvoiceStatus, 'active' | 'pending' | 'warning' | 'danger' | 'neutral'> = {
  draft: 'neutral',
  sent: 'warning',
  paid: 'active',
  void: 'danger',
};

const statusLabelMap: Record<InvoiceStatus, string> = {
  draft: 'Draf',
  sent: 'Menunggu Pembayaran',
  paid: 'Lunas',
  void: 'Dibatalkan',
};

export const InvoiceList: React.FC<InvoiceListProps> = ({
  invoices,
  isLoading,
  selectedStatus = 'all',
  onStatusChange,
  onViewInvoice,
  onPayInvoice,
  onSendInvoice,
  onVoidInvoice,
  isStaff = false,
}) => {
  const filterOptions: { label: string; value: InvoiceStatus | 'all' }[] = isStaff
    ? [
        { label: 'Semua', value: 'all' },
        { label: 'Draf', value: 'draft' },
        { label: 'Menunggu', value: 'sent' },
        { label: 'Lunas', value: 'paid' },
        { label: 'Batal', value: 'void' },
      ]
    : [
        { label: 'Semua', value: 'all' },
        { label: 'Menunggu Pembayaran', value: 'sent' },
        { label: 'Lunas', value: 'paid' },
        { label: 'Dibatalkan', value: 'void' },
      ];

  return (
    <div className="space-y-4">
      {/* Filter Tabs */}
      {onStatusChange && (
        <div className="flex flex-wrap items-center gap-1 border-b border-border pb-2">
          {filterOptions.map((opt) => {
            const isActive = selectedStatus === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onStatusChange(opt.value)}
                className={`cursor-pointer min-h-[44px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'text-text-muted hover:text-text hover:bg-surface-raised'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Tabel Tagihan */}
      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : invoices.length === 0 ? (
        <EmptyState
          title="Tidak Ada Tagihan"
          description={
            selectedStatus === 'all'
              ? 'Belum ada riwayat tagihan yang tercatat.'
              : `Tidak ada tagihan dengan status "${statusLabelMap[selectedStatus as InvoiceStatus] || selectedStatus}".`
          }
        />
      ) : (
        <div className="rounded-lg border border-border overflow-x-auto bg-surface">
          <Table>
            <TableHeader>
              <TableRow className="border-border bg-surface-raised">
                <TableHead className="text-text-muted text-xs">Nomor Tagihan</TableHead>
                <TableHead className="text-text-muted text-xs">Periode</TableHead>
                <TableHead className="text-text-muted text-xs">Jatuh Tempo</TableHead>
                <TableHead className="text-text-muted text-xs text-right">Total (IDR)</TableHead>
                <TableHead className="text-text-muted text-xs">Status</TableHead>
                <TableHead className="text-text-muted text-xs text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((inv) => {
                const canPay = !isStaff && inv.status === 'sent' && onPayInvoice;
                const canSend = isStaff && inv.status === 'draft' && onSendInvoice;
                const canVoid =
                  isStaff &&
                  (inv.status === 'draft' || inv.status === 'sent') &&
                  onVoidInvoice;

                return (
                  <TableRow key={inv.id} className="border-border hover:bg-surface-raised transition-colors">
                    <TableCell className="font-mono text-xs font-semibold text-text">
                      {inv.number}
                    </TableCell>
                    <TableCell className="text-xs text-text-muted">
                      {formatDate(inv.period_start)} – {formatDate(inv.period_end)}
                    </TableCell>
                    <TableCell className="text-xs text-text-muted">
                      {formatDate(inv.due_date)}
                    </TableCell>
                    <TableCell className="text-xs font-bold text-text text-right">
                      {formatRupiah(inv.total)}
                    </TableCell>
                    <TableCell>
                      <StatusPill status={statusMap[inv.status] || 'neutral'}>
                        {statusLabelMap[inv.status] || inv.status}
                      </StatusPill>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onViewInvoice(inv)}
                          className="cursor-pointer text-xs"
                        >
                          Lihat Rincian
                        </Button>

                        {canPay && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => onPayInvoice(inv)}
                            className="cursor-pointer text-xs"
                          >
                            Unggah Bukti
                          </Button>
                        )}

                        {canSend && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => onSendInvoice(inv)}
                            className="cursor-pointer text-xs"
                          >
                            Kirim ke Klien
                          </Button>
                        )}

                        {canVoid && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => onVoidInvoice(inv)}
                            className="cursor-pointer text-xs"
                          >
                            Batalkan
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

InvoiceList.displayName = 'InvoiceList';

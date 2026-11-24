import * as React from 'react';
import type { Invoice, InvoiceStatus, Payment } from '../types/billing.types';
import { StatusPill } from '@/shared/ui/status-pill';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/shared/ui/table';
import { formatRupiah, formatDate, formatDateTime } from '@/shared/lib/format';

export interface InvoiceDetailViewProps {
  invoice?: Invoice | null;
  isLoading: boolean;
  onBack: () => void;
  onPay?: () => void;
  onDownloadProof?: (paymentId: string) => void;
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

const paymentStatusMap: Record<string, 'active' | 'pending' | 'danger' | 'neutral'> = {
  confirmed: 'active',
  pending: 'pending',
  rejected: 'danger',
};

const paymentLabelMap: Record<string, string> = {
  confirmed: 'Dikonfirmasi',
  pending: 'Menunggu Peninjauan',
  rejected: 'Ditolak',
};

export const InvoiceDetailView: React.FC<InvoiceDetailViewProps> = ({
  invoice,
  isLoading,
  onBack,
  onPay,
  onDownloadProof,
  isStaff = false,
}) => {
  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="rounded-lg border border-border bg-surface p-6 text-center space-y-3">
        <p className="text-text-muted text-sm">Tagihan tidak ditemukan atau telah dihapus.</p>
        <Button variant="secondary" onClick={onBack} className="cursor-pointer">
          Kembali ke Daftar Tagihan
        </Button>
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  const items = invoice.items || [];
  const payments = invoice.payments || [];
  const canPay = !isStaff && invoice.status === 'sent' && onPay;

  return (
    <div className="space-y-6">
      {/* Tombol Aksi Layar (Disembunyikan saat cetak) */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="secondary"
          size="sm"
          onClick={onBack}
          className="cursor-pointer min-h-[44px]"
        >
          &larr; Kembali
        </Button>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handlePrint}
            className="cursor-pointer min-h-[44px]"
          >
            Cetak Tagihan
          </Button>

          {canPay && (
            <Button
              variant="primary"
              size="sm"
              onClick={onPay}
              className="cursor-pointer min-h-[44px]"
            >
              Unggah Bukti Bayar
            </Button>
          )}
        </div>
      </div>

      {/* Kontainer Tagihan Cetak & Layar */}
      <div className="invoice-printable rounded-lg border border-border bg-surface p-6 md:p-8 space-y-6 shadow-sm print:border-none print:shadow-none print:p-0">
        {/* Header Tagihan */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-primary block">
              GiLabs Development as a Service
            </span>
            <h1 className="text-2xl font-bold text-text mt-1">TAGIHAN RESMI</h1>
            <span className="font-mono text-sm font-semibold text-text-muted mt-1 block">
              Nomor: {invoice.number}
            </span>
          </div>

          <div className="text-right">
            <StatusPill status={statusMap[invoice.status] || 'neutral'} className="text-xs">
              {statusLabelMap[invoice.status] || invoice.status}
            </StatusPill>
            <div className="mt-2 text-xs text-text-muted space-y-0.5">
              <p>Jatuh Tempo: <span className="font-semibold text-text">{formatDate(invoice.due_date)}</span></p>
              {invoice.paid_at && (
                <p className="text-success font-medium">Lunas pada: {formatDate(invoice.paid_at)}</p>
              )}
            </div>
          </div>
        </div>

        {/* Informasi Periode & Rekening Pembayaran */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-lg border border-border-subtle bg-surface-raised p-4 space-y-1">
            <span className="font-semibold text-text-muted uppercase tracking-wider block">
              Periode Langganan
            </span>
            <p className="text-sm font-medium text-text">
              {formatDate(invoice.period_start)} – {formatDate(invoice.period_end)}
            </p>
            <p className="text-text-subtle mt-1">
              {invoice.issued_at ? `Diterbitkan: ${formatDate(invoice.issued_at)}` : 'Draf belum diterbitkan'}
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-surface-raised p-4 space-y-1">
            <span className="font-semibold text-text-muted uppercase tracking-wider block">
              Instruksi Transfer Bank
            </span>
            <p className="text-sm font-medium text-text">Bank Central Asia (BCA)</p>
            <p className="font-mono text-xs text-text">No. Rek: 123-456-7890</p>
            <p className="text-text-subtle">a.n. PT Global Inovasi Lab</p>
          </div>
        </div>

        {/* Tabel Baris Item */}
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-text">Rincian Layanan</h2>
          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-border bg-surface-raised">
                  <TableHead className="text-text-muted text-xs">Deskripsi</TableHead>
                  <TableHead className="text-text-muted text-xs text-center">Kuantitas</TableHead>
                  <TableHead className="text-text-muted text-xs text-right">Harga Satuan</TableHead>
                  <TableHead className="text-text-muted text-xs text-right">Jumlah</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-text-muted text-xs py-4">
                      Tidak ada baris item
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item) => (
                    <TableRow key={item.id} className="border-border">
                      <TableCell className="text-xs text-text font-medium">
                        {item.description}
                      </TableCell>
                      <TableCell className="text-xs text-text text-center">
                        {item.qty}
                      </TableCell>
                      <TableCell className="text-xs text-text text-right">
                        {formatRupiah(item.unit_price)}
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-text text-right">
                        {formatRupiah(item.amount)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Total Tagihan */}
        <div className="flex justify-end pt-2 border-t border-border">
          <div className="w-full max-w-xs space-y-1 text-right">
            <div className="flex justify-between text-xs text-text-muted">
              <span>Subtotal:</span>
              <span>{formatRupiah(invoice.total)}</span>
            </div>
            <div className="flex justify-between text-xs text-text-muted">
              <span>PPN (0% DaaS Hipotetis):</span>
              <span>Rp0</span>
            </div>
            <div className="flex justify-between text-base font-bold text-text pt-2 border-t border-border">
              <span>Total Pembayaran:</span>
              <span className="text-primary">{formatRupiah(invoice.total)}</span>
            </div>
          </div>
        </div>

        {/* Riwayat Pembayaran (Layar Saja) */}
        {payments.length > 0 && (
          <div className="print:hidden space-y-3 pt-4 border-t border-border">
            <h2 className="text-sm font-semibold text-text">Riwayat Pembayaran</h2>
            <div className="space-y-2">
              {payments.map((pmt: Payment) => (
                <div
                  key={pmt.id}
                  className="rounded-lg border border-border bg-surface-raised p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-text">{formatRupiah(pmt.amount)}</span>
                      <StatusPill status={paymentStatusMap[pmt.status] || 'neutral'}>
                        {paymentLabelMap[pmt.status] || pmt.status}
                      </StatusPill>
                    </div>
                    <p className="text-text-subtle">
                      Tanggal Bayar: {formatDateTime(pmt.paid_date)}
                    </p>
                    {pmt.review_note && (
                      <p className="text-danger mt-1">
                        Catatan Staf: {pmt.review_note}
                      </p>
                    )}
                  </div>

                  {onDownloadProof && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onDownloadProof(pmt.id)}
                      className="cursor-pointer text-xs"
                    >
                      Unduh Bukti Transfer
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Catatan Kaki Tagihan */}
        <div className="text-center text-xs text-text-subtle pt-6 border-t border-border-subtle">
          <p>Terima kasih atas kepercayaan Anda bermitra bersama GiLabs Portal.</p>
          <p className="mt-0.5">Pertanyaan terkait tagihan dapat disampaikan ke billing@gilabs.id.</p>
        </div>
      </div>
    </div>
  );
};

InvoiceDetailView.displayName = 'InvoiceDetailView';

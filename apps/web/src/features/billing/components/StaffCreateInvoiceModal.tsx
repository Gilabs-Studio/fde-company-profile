import * as React from 'react';
import type { CreateInvoiceRequest, CreateInvoiceItemRequest } from '../types/billing.types';
import { Dialog } from '@/shared/ui/dialog';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { formatRupiah } from '@/shared/lib/format';

export interface StaffCreateInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  orgId: string;
  orgName?: string;
  onCreateInvoice: (data: CreateInvoiceRequest) => Promise<void>;
  isCreating: boolean;
  createError?: string | null;
}

export const StaffCreateInvoiceModal: React.FC<StaffCreateInvoiceModalProps> = ({
  isOpen,
  onClose,
  orgId,
  orgName,
  onCreateInvoice,
  isCreating,
  createError,
}) => {
  const [periodStart, setPeriodStart] = React.useState('');
  const [periodEnd, setPeriodEnd] = React.useState('');
  const [dueDate, setDueDate] = React.useState('');
  const [items, setItems] = React.useState<CreateInvoiceItemRequest[]>([
    { description: 'Langganan Pengembangan Bulanan', qty: 1, unit_price: 15000000 },
  ]);
  const [clientError, setClientError] = React.useState<string | null>(null);

  // Set default dates (1st of current month to end of current month, due date in 10 days)
  React.useEffect(() => {
    if (isOpen) {
      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
        .toISOString()
        .split('T')[0];
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0)
        .toISOString()
        .split('T')[0];
      const due = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 10)
        .toISOString()
        .split('T')[0];

      setPeriodStart(firstDay);
      setPeriodEnd(lastDay);
      setDueDate(due);
      setItems([{ description: 'Langganan Pengembangan Bulanan', qty: 1, unit_price: 15000000 }]);
      setClientError(null);
    }
  }, [isOpen]);

  const handleItemChange = (
    index: number,
    field: keyof CreateInvoiceItemRequest,
    val: string | number
  ) => {
    setItems((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        [field]: val,
      };
      return copy;
    });
  };

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      { description: '', qty: 1, unit_price: 0 },
    ]);
  };

  const removeItemRow = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const calculatedTotal = items.reduce(
    (acc, it) => acc + (Number(it.qty) || 0) * (Number(it.unit_price) || 0),
    0
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClientError(null);

    if (!periodStart || !periodEnd || !dueDate) {
      setClientError('Semua tanggal wajib diisi.');
      return;
    }

    if (items.length === 0) {
      setClientError('Minimal harus ada 1 baris item tagihan.');
      return;
    }

    for (let i = 0; i < items.length; i++) {
      if (!items[i].description.trim()) {
        setClientError(`Deskripsi pada baris ke-${i + 1} tidak boleh kosong.`);
        return;
      }
      if (items[i].qty < 1) {
        setClientError(`Kuantitas pada baris ke-${i + 1} minimal 1.`);
        return;
      }
      if (items[i].unit_price < 0) {
        setClientError(`Harga satuan pada baris ke-${i + 1} tidak boleh negatif.`);
        return;
      }
    }

    try {
      await onCreateInvoice({
        period_start: periodStart,
        period_end: periodEnd,
        due_date: dueDate,
        items,
      });
      onClose();
    } catch {
      // Error handled via props
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={isCreating ? () => {} : onClose}
      size="lg"
      aria-labelledby="create-invoice-title"
    >
      <div className="p-6 space-y-5">
        <div>
          <h2 id="create-invoice-title" className="text-lg font-bold text-text">
            Buat Tagihan Baru
          </h2>
          <p className="text-xs text-text-muted mt-1">
            Klien: <span className="font-semibold text-text">{orgName || orgId}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Baris Tanggal */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label htmlFor="period-start" className="text-xs font-semibold text-text">
                Awal Periode
              </label>
              <Input
                id="period-start"
                type="date"
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                disabled={isCreating}
                required
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="period-end" className="text-xs font-semibold text-text">
                Akhir Periode
              </label>
              <Input
                id="period-end"
                type="date"
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                disabled={isCreating}
                required
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="due-date" className="text-xs font-semibold text-text">
                Jatuh Tempo
              </label>
              <Input
                id="due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                disabled={isCreating}
                required
              />
            </div>
          </div>

          {/* Baris Item Dinamis */}
          <div className="space-y-2 pt-2 border-t border-border">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-text">Baris Item Tagihan</label>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={addItemRow}
                disabled={isCreating}
                className="cursor-pointer text-xs"
              >
                + Tambah Item
              </Button>
            </div>

            <div className="space-y-2">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-border bg-surface-raised p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                >
                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      placeholder="Deskripsi layanan"
                      value={item.description}
                      onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                      disabled={isCreating}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-surface text-text"
                      required
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      placeholder="Qty"
                      min={1}
                      value={item.qty}
                      onChange={(e) => handleItemChange(idx, 'qty', parseInt(e.target.value, 10) || 1)}
                      disabled={isCreating}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-surface text-text text-center"
                      required
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <input
                      type="number"
                      placeholder="Harga satuan (IDR)"
                      min={0}
                      step={50000}
                      value={item.unit_price}
                      onChange={(e) => handleItemChange(idx, 'unit_price', parseInt(e.target.value, 10) || 0)}
                      disabled={isCreating}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border bg-surface text-text text-right"
                      required
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-1">
                    <span className="text-xs font-semibold text-text sm:hidden">
                      {formatRupiah(item.qty * item.unit_price)}
                    </span>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItemRow(idx)}
                        disabled={isCreating}
                        className="cursor-pointer text-danger text-xs hover:underline min-h-[44px] px-2"
                        title="Hapus baris"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ringkasan Total */}
          <div className="rounded-lg border border-border bg-surface-raised p-3 flex items-center justify-between">
            <span className="text-xs text-text-muted font-medium">Total Tagihan (Otomatis):</span>
            <span className="text-base font-bold text-primary">
              {formatRupiah(calculatedTotal)}
            </span>
          </div>

          {clientError && (
            <div className="rounded-lg border border-danger/30 bg-danger-subtle p-3 text-xs text-danger">
              {clientError}
            </div>
          )}

          {createError && (
            <div className="rounded-lg border border-danger/30 bg-danger-subtle p-3 text-xs text-danger">
              {createError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isCreating}
              className="cursor-pointer min-h-[44px]"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isCreating || calculatedTotal <= 0}
              className="cursor-pointer min-h-[44px]"
            >
              {isCreating ? 'Menyimpan...' : 'Simpan Draf Tagihan'}
            </Button>
          </div>
        </form>
      </div>
    </Dialog>
  );
};

StaffCreateInvoiceModal.displayName = 'StaffCreateInvoiceModal';

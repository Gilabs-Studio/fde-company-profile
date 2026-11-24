import * as React from 'react';
import type { Plan } from '../types/billing.types';
import { Dialog } from '@/shared/ui/dialog';
import { Button } from '@/shared/ui/button';
import { Select } from '@/shared/ui/select';
import { formatRupiah } from '@/shared/lib/format';

export interface StaffAssignPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  orgId: string;
  orgName?: string;
  plans: Plan[];
  onAssign: (planId: string) => Promise<void>;
  isAssigning: boolean;
  assignError?: string | null;
}

export const StaffAssignPlanModal: React.FC<StaffAssignPlanModalProps> = ({
  isOpen,
  onClose,
  orgId,
  orgName,
  plans,
  onAssign,
  isAssigning,
  assignError,
}) => {
  const [selectedPlanId, setSelectedPlanId] = React.useState<string>('');

  React.useEffect(() => {
    if (plans.length > 0 && !selectedPlanId) {
      setSelectedPlanId(plans[0].id);
    }
  }, [plans, selectedPlanId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlanId || isAssigning) return;
    try {
      await onAssign(selectedPlanId);
      onClose();
    } catch {
      // Error ditangani via prop
    }
  };

  const selectedPlan = plans.find((p) => p.id === selectedPlanId);

  return (
    <Dialog
      isOpen={isOpen}
      onClose={isAssigning ? () => {} : onClose}
      size="md"
      aria-labelledby="assign-plan-title"
    >
      <div className="p-6 space-y-5">
        <div>
          <h2 id="assign-plan-title" className="text-lg font-bold text-text">
            Tetapkan Paket Langganan
          </h2>
          <p className="text-xs text-text-muted mt-1">
            Organisasi: <span className="font-semibold text-text">{orgName || orgId}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="plan-select" className="text-xs font-semibold text-text">
              Pilih Paket Langganan
            </label>
            <Select
              id="plan-select"
              value={selectedPlanId}
              onChange={(e) => setSelectedPlanId(e.target.value)}
              disabled={isAssigning}
              className="w-full"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatRupiah(p.price_idr)} ({p.active_slots} Slot)
                </option>
              ))}
            </Select>
          </div>

          {selectedPlan && (
            <div className="rounded-lg border border-border bg-surface-raised p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-text-muted">Biaya Bulanan:</span>
                <span className="font-bold text-text">{formatRupiah(selectedPlan.price_idr)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Batas Slot Aktif:</span>
                <span className="font-semibold text-primary">{selectedPlan.active_slots} Slot Pengerjaan</span>
              </div>
              <p className="text-text-subtle pt-1 border-t border-border-subtle mt-1">
                {selectedPlan.description}
              </p>
            </div>
          )}

          {assignError && (
            <div className="rounded-lg border border-danger/30 bg-danger-subtle p-3 text-xs text-danger">
              {assignError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isAssigning}
              className="cursor-pointer min-h-[44px]"
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={!selectedPlanId || isAssigning}
              className="cursor-pointer min-h-[44px]"
            >
              {isAssigning ? 'Menyimpan...' : 'Simpan & Terapkan'}
            </Button>
          </div>
        </form>
      </div>
    </Dialog>
  );
};

StaffAssignPlanModal.displayName = 'StaffAssignPlanModal';

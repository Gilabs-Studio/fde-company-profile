import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { NumericInput } from '@/components/ui/numeric-input';
import { serverSchema } from '../schemas/maintenance.schema';
import type { SaveServerPayload, ServerItem } from '../types/maintenance.types';

export interface StaffVpsModalProps {
  isOpen: boolean;
  onClose: () => void;
  server?: ServerItem | null;
  onSubmit: (payload: SaveServerPayload) => Promise<unknown>;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

export function StaffVpsModal({
  isOpen,
  onClose,
  server,
  onSubmit,
  isSubmitting = false,
  errorMessage,
}: StaffVpsModalProps) {
  const nameId = React.useId();
  const providerId = React.useId();
  const regionId = React.useId();
  const ipId = React.useId();
  const vcpuId = React.useId();
  const ramId = React.useId();
  const diskId = React.useId();
  const osId = React.useId();
  const costId = React.useId();
  const statusId = React.useId();
  const notesId = React.useId();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<SaveServerPayload>({
    resolver: zodResolver(serverSchema),
    defaultValues: {
      name: server?.name ?? '',
      provider: server?.provider ?? '',
      region: server?.region ?? '',
      ip_address: server?.ip_address ?? '',
      vcpu: server?.vcpu ?? 2,
      ram_gb: server?.ram_gb ?? 4,
      disk_gb: server?.disk_gb ?? 50,
      os_info: server?.os_info ?? 'Ubuntu 24.04 LTS',
      monthly_cost_idr: server?.monthly_cost_idr ?? 0,
      status: server?.status ?? 'healthy',
      notes: server?.notes ?? '',
    },
  });

  React.useEffect(() => {
    if (isOpen) {
      reset({
        name: server?.name ?? '',
        provider: server?.provider ?? '',
        region: server?.region ?? '',
        ip_address: server?.ip_address ?? '',
        vcpu: server?.vcpu ?? 2,
        ram_gb: server?.ram_gb ?? 4,
        disk_gb: server?.disk_gb ?? 50,
        os_info: server?.os_info ?? 'Ubuntu 24.04 LTS',
        monthly_cost_idr: server?.monthly_cost_idr ?? 0,
        status: server?.status ?? 'healthy',
        notes: server?.notes ?? '',
      });
    }
  }, [isOpen, reset, server]);

  const submitForm = async (values: SaveServerPayload) => {
    await onSubmit(values);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={server ? 'Kelola VPS' : 'Tambah VPS'}
      description="Catat kapasitas node VPS untuk memetakan lokasi deploy aplikasi klien."
      preventCloseWhenDirty={isDirty}
    >
      <form onSubmit={handleSubmit(submitForm)} className="space-y-3.5" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor={nameId} className="block text-xs font-medium text-foreground">
              Nama Node <span aria-hidden="true">*</span>
            </label>
            <Input
              id={nameId}
              autoFocus
              placeholder="prod-jkt-01"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={Boolean(errors.name)}
              {...register('name')}
            />
            {errors.name && (
              <p role="alert" className="text-xs text-destructive">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor={ipId} className="block text-xs font-medium text-foreground">
              Alamat IP / Host
            </label>
            <Input
              id={ipId}
              placeholder="103.10.20.30"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              {...register('ip_address')}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor={providerId} className="block text-xs font-medium text-foreground">
              Provider
            </label>
            <Input id={providerId} placeholder="Biznet Gio / Hetzner" {...register('provider')} />
          </div>
          <div className="space-y-1">
            <label htmlFor={regionId} className="block text-xs font-medium text-foreground">
              Region
            </label>
            <Input id={regionId} placeholder="Jakarta / Singapore" {...register('region')} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="space-y-1">
            <label htmlFor={vcpuId} className="block text-xs font-medium text-foreground">
              vCPU
            </label>
            <Input id={vcpuId} type="number" min={1} {...register('vcpu')} />
          </div>
          <div className="space-y-1">
            <label htmlFor={ramId} className="block text-xs font-medium text-foreground">
              RAM (GB)
            </label>
            <Input id={ramId} type="number" min={1} {...register('ram_gb')} />
          </div>
          <div className="space-y-1">
            <label htmlFor={diskId} className="block text-xs font-medium text-foreground">
              Disk (GB)
            </label>
            <Input id={diskId} type="number" min={1} {...register('disk_gb')} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="space-y-1">
            <label htmlFor={osId} className="block text-xs font-medium text-foreground">
              Sistem Operasi
            </label>
            <Input
              id={osId}
              placeholder="Ubuntu 24.04"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              {...register('os_info')}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor={costId} className="block text-xs font-medium text-foreground">
              Biaya/Bulan (Rp)
            </label>
            <NumericInput
              id={costId}
              value={Number(watch('monthly_cost_idr') ?? 0)}
              onValueChange={(val) =>
                setValue('monthly_cost_idr', val, { shouldDirty: true })
              }
            />
          </div>
          <div className="space-y-1">
            <label htmlFor={statusId} className="block text-xs font-medium text-foreground">
              Status
            </label>
            <select id={statusId} {...register('status')} className="native-select w-full">
              <option value="healthy">Sehat</option>
              <option value="warning">Perhatian</option>
              <option value="maintenance">Pemeliharaan</option>
              <option value="offline">Offline</option>
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor={notesId} className="block text-xs font-medium text-foreground">
            Catatan Operasional
          </label>
          <textarea
            id={notesId}
            rows={2}
            placeholder="Catatan akses SSH, port, atau jadwal reboot..."
            className="w-full rounded-xl border border-border bg-surface-raised px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            {...register('notes')}
          />
        </div>

        {errorMessage && (
          <div role="alert" className="rounded-xl bg-danger-subtle px-3 py-2 text-xs text-destructive">
            {errorMessage}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" size="sm" isLoading={isSubmitting}>
            Simpan
          </Button>
        </div>
      </form>
    </Modal>
  );
}

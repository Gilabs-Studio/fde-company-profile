import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Paperclip } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { resolveAppTicketSchema } from '../schemas/maintenance.schema';
import type { AppTicket, ResolveAppTicketPayload, UpdateLogKind } from '../types/maintenance.types';

export interface StaffResolveTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: AppTicket | null;
  defaultVersion?: string;
  onSubmit: (ticketId: string, payload: ResolveAppTicketPayload) => Promise<unknown>;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

type FormValues = {
  kind: UpdateLogKind;
  version_label?: string;
  summary: string;
};

export function StaffResolveTicketModal({
  isOpen,
  onClose,
  ticket,
  defaultVersion = '',
  onSubmit,
  isSubmitting = false,
  errorMessage,
}: StaffResolveTicketModalProps) {
  const kindId = React.useId();
  const verId = React.useId();
  const summaryId = React.useId();

  const defaultKind: UpdateLogKind =
    ticket?.kind === 'improvement' ? 'improvement' : 'bugfix';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(resolveAppTicketSchema),
    defaultValues: {
      kind: defaultKind,
      version_label: defaultVersion,
      summary: '',
    },
  });

  React.useEffect(() => {
    if (isOpen && ticket) {
      reset({
        kind: ticket.kind === 'improvement' ? 'improvement' : 'bugfix',
        version_label: defaultVersion,
        summary: '',
      });
    }
  }, [defaultVersion, isOpen, reset, ticket]);

  const submitForm = async (values: FormValues) => {
    if (!ticket) return;
    await onSubmit(ticket.id, {
      kind: values.kind,
      version_label: values.version_label?.trim() || '',
      summary: values.summary.trim(),
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Selesaikan Laporan"
      description={
        ticket
          ? `${ticket.app_name_snapshot} · Catatan penyelesaian otomatis masuk ke timeline aplikasi.`
          : undefined
      }
      preventCloseWhenDirty={isDirty}
    >
      {ticket && (
        <div className="mb-4 rounded-xl border border-border/70 bg-surface-raised p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-foreground">{ticket.title}</span>
            <span className="text-muted-foreground">{ticket.org_name_snapshot}</span>
          </div>
          {ticket.description && (
            <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
              {ticket.description}
            </p>
          )}
          {ticket.attachments && ticket.attachments.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {ticket.attachments.map((att) => (
                <a
                  key={att.asset_id}
                  href={`/api/v1/staff/assets/${encodeURIComponent(att.asset_id)}/content`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-border bg-card text-xs text-foreground hover:bg-secondary transition-colors cursor-pointer"
                >
                  <Paperclip className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="max-w-44 truncate">{att.name}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit(submitForm)} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor={kindId} className="block text-xs font-medium text-foreground">
              Kategori Timeline
            </label>
            <select id={kindId} {...register('kind')} className="native-select w-full">
              <option value="bugfix">Perbaikan Bug</option>
              <option value="feature">Fitur Baru</option>
              <option value="improvement">Peningkatan</option>
              <option value="security">Pembaruan Keamanan</option>
              <option value="version">Rilis Versi</option>
              <option value="backup">Uji Backup</option>
              <option value="ssl">Pembaruan SSL/Domain</option>
              <option value="incident">Penanganan Insiden</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor={verId} className="block text-xs font-medium text-foreground">
              Label Versi (Opsional)
            </label>
            <Input
              id={verId}
              placeholder="v1.0.2"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              {...register('version_label')}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={summaryId} className="block text-xs font-medium text-foreground">
            Catatan Selesai <span aria-hidden="true">*</span>
          </label>
          <textarea
            id={summaryId}
            autoFocus
            rows={3}
            placeholder="Contoh: Perbaikan tombol cetak struk pada Safari iOS dan penyesuaian layout."
            aria-invalid={Boolean(errors.summary)}
            className="w-full rounded-xl border border-border bg-surface-raised px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            {...register('summary')}
          />
          {errors.summary && (
            <p role="alert" className="text-xs text-destructive">
              {errors.summary.message}
            </p>
          )}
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
            Selesaikan
          </Button>
        </div>
      </form>
    </Modal>
  );
}

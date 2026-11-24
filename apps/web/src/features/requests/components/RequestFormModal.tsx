import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogContent,
  DialogFooter,
} from '@/shared/ui/dialog';
import { FormField, FieldLabel, FieldDescription, FieldError } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import { Textarea } from '@/shared/ui/textarea';
import { Select } from '@/shared/ui/select';
import { Button } from '@/shared/ui/button';
import {
  createRequestSchema,
  type CreateRequestFormValues,
} from '../schemas/request.schema';
import type { RequestItem } from '../types/request.types';
import { KIND_LABELS, PRIORITY_LABELS } from '../utils/status.utils';

export interface RequestFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: RequestItem | null;
  onSubmit: (values: CreateRequestFormValues) => Promise<void> | void;
  isLoading: boolean;
  errorMessage?: string | null;
}

export const RequestFormModal: React.FC<RequestFormModalProps> = ({
  isOpen,
  onClose,
  initialData,
  onSubmit,
  isLoading,
  errorMessage,
}) => {
  const isEdit = Boolean(initialData);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateRequestFormValues>({
    resolver: zodResolver(createRequestSchema),
    defaultValues: {
      title: initialData?.title || '',
      description: initialData?.description || '',
      acceptance_criteria: initialData?.acceptance_criteria || '',
      kind: initialData?.kind || 'feature',
      priority: initialData?.priority || 'normal',
    },
  });

  React.useEffect(() => {
    if (isOpen) {
      reset({
        title: initialData?.title || '',
        description: initialData?.description || '',
        acceptance_criteria: initialData?.acceptance_criteria || '',
        kind: initialData?.kind || 'feature',
        priority: initialData?.priority || 'normal',
      });
    }
  }, [isOpen, initialData, reset]);

  const handleFormSubmit = async (data: CreateRequestFormValues) => {
    await onSubmit(data);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={isLoading ? () => {} : onClose}
      size="lg"
      aria-labelledby="request-form-title"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)}>
        <DialogHeader>
          <DialogTitle id="request-form-title">
            {isEdit ? 'Ubah Backlog Request' : 'Buat Backlog Request Baru'}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Perbarui rincian request. Perubahan hanya diperbolehkan saat status request masih Inbox.'
              : 'Tambahkan request baru ke dalam inbox backlog untuk dievaluasi oleh tim engineering.'}
          </DialogDescription>
        </DialogHeader>

        <DialogContent className="space-y-4 overflow-y-auto pr-1">
          {errorMessage && (
            <div
              role="alert"
              className="p-3 text-xs rounded-md bg-danger-subtle text-danger border border-danger/20 flex items-center gap-2"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Title */}
          <FormField isRequired isError={Boolean(errors.title)}>
            <FieldLabel>Judul Request</FieldLabel>
            <Input
              placeholder="Contoh: Tambah export CSV pada modul transaksi"
              disabled={isLoading}
              isError={Boolean(errors.title)}
              {...register('title')}
            />
            {errors.title && <FieldError>{errors.title.message}</FieldError>}
          </FormField>

          {/* Kind & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField isRequired isError={Boolean(errors.kind)}>
              <FieldLabel>Jenis Request</FieldLabel>
              <Select disabled={isLoading} isError={Boolean(errors.kind)} {...register('kind')}>
                {Object.entries(KIND_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
              {errors.kind && <FieldError>{errors.kind.message}</FieldError>}
            </FormField>

            <FormField isRequired isError={Boolean(errors.priority)}>
              <FieldLabel>Prioritas</FieldLabel>
              <Select disabled={isLoading} isError={Boolean(errors.priority)} {...register('priority')}>
                {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
              {errors.priority && <FieldError>{errors.priority.message}</FieldError>}
            </FormField>
          </div>

          {/* Description */}
          <FormField isRequired isError={Boolean(errors.description)}>
            <FieldLabel>Deskripsi</FieldLabel>
            <Textarea
              rows={4}
              placeholder="Jelaskan kebutuhan, masalah yang dihadapi, atau hasil yang diharapkan..."
              disabled={isLoading}
              isError={Boolean(errors.description)}
              {...register('description')}
            />
            <FieldDescription>Minimal 10 karakter.</FieldDescription>
            {errors.description && <FieldError>{errors.description.message}</FieldError>}
          </FormField>

          {/* Acceptance Criteria */}
          <FormField isError={Boolean(errors.acceptance_criteria)}>
            <FieldLabel>Kriteria Penerimaan (Acceptance Criteria)</FieldLabel>
            <Textarea
              rows={3}
              placeholder="Contoh: Tombol export tampil di kanan atas tabel, file terunduh dengan format UTF-8..."
              disabled={isLoading}
              isError={Boolean(errors.acceptance_criteria)}
              {...register('acceptance_criteria')}
            />
            <FieldDescription>
              Opsional. Tolok ukur yang harus dipenuhi agar tugas dapat dinyatakan selesai.
            </FieldDescription>
            {errors.acceptance_criteria && (
              <FieldError>{errors.acceptance_criteria.message}</FieldError>
            )}
          </FormField>
        </DialogContent>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
            className="cursor-pointer"
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isLoading}
            loadingText="Menyimpan..."
            className="cursor-pointer"
          >
            {isEdit ? 'Simpan Perubahan' : 'Buat Request'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};

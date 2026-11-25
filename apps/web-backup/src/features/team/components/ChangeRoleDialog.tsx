import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Shield, AlertCircle } from 'lucide-react';
import { updateRoleSchema, type UpdateRoleSchema } from '../schemas/team.schema';
import type { TeamMember } from '../types/team.types';
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogContent,
  DialogFooter,
} from '@/shared/ui/dialog';
import { Button } from '@/shared/ui/button';
import { Select } from '@/shared/ui/select';
import { FormField, FieldLabel, FieldError } from '@/shared/ui/form-field';

export interface ChangeRoleDialogProps {
  member: TeamMember | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (memberId: string, role: 'client_owner' | 'client_member') => void;
  isLoading: boolean;
  errorMessage?: string | null;
}

export const ChangeRoleDialog: React.FC<ChangeRoleDialogProps> = ({
  member,
  isOpen,
  onClose,
  onSubmit,
  isLoading,
  errorMessage,
}) => {
  const currentRole = (member?.role as 'client_owner' | 'client_member') || 'client_member';

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<UpdateRoleSchema>({
    resolver: zodResolver(updateRoleSchema),
    defaultValues: {
      role: currentRole,
    },
  });

  React.useEffect(() => {
    if (member && isOpen) {
      reset({ role: (member.role as 'client_owner' | 'client_member') || 'client_member' });
    }
  }, [member, isOpen, reset]);

  const handleFormSubmit = (data: UpdateRoleSchema) => {
    if (!member) return;
    onSubmit(member.id, data.role);
  };

  return (
    <Dialog isOpen={isOpen} onClose={onClose} size="md">
      <DialogHeader>
        <DialogTitle>Ubah Peran Anggota</DialogTitle>
        <DialogDescription>
          Perbarui wewenang akses untuk {member?.user?.name || member?.user?.email || 'anggota ini'}.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate>
        <DialogContent className="space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-3 p-3 text-sm rounded-md bg-danger/10 border border-danger/30 text-danger"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{errorMessage}</div>
            </div>
          )}

          <div className="p-3 bg-surface-raised rounded-md text-xs space-y-1">
            <p className="font-semibold text-text">Perhatian:</p>
            <p className="text-text-muted">
              Organisasi harus memiliki setidaknya satu pemilik (<span className="font-mono">client_owner</span>).
              Menurunkan peran pemilik terakhir akan ditolak oleh sistem.
            </p>
          </div>

          <FormField id="change-role-select" isError={!!errors.role} isRequired>
            <FieldLabel>Pilih Peran Baru</FieldLabel>
            <div className="relative">
              <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none z-10" />
              <Select
                id="change-role-select"
                disabled={isLoading}
                className="pl-9"
                {...register('role')}
                options={[
                  { value: 'client_member', label: 'Anggota Tim (client_member)' },
                  { value: 'client_owner', label: 'Pemilik Organisasi (client_owner)' },
                ]}
              />
            </div>
            <FieldError>{errors.role?.message}</FieldError>
          </FormField>
        </DialogContent>

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isLoading}
            className="cursor-pointer"
          >
            Batal
          </Button>
          <Button
            type="submit"
            isLoading={isLoading}
            disabled={isLoading || !isDirty}
            className="cursor-pointer"
          >
            Simpan Peran
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};

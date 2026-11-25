import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, Shield, AlertCircle } from 'lucide-react';
import { inviteMemberSchema, type InviteMemberSchema } from '../schemas/team.schema';
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogContent,
  DialogFooter,
} from '@/shared/ui/dialog';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Select } from '@/shared/ui/select';
import { FormField, FieldLabel, FieldError } from '@/shared/ui/form-field';

export interface InviteMemberDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: InviteMemberSchema) => void;
  isLoading: boolean;
  errorMessage?: string | null;
}

export const InviteMemberDialog: React.FC<InviteMemberDialogProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isLoading,
  errorMessage,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<InviteMemberSchema>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: {
      email: '',
      role: 'client_member',
    },
  });

  React.useEffect(() => {
    if (isOpen) {
      reset({ email: '', role: 'client_member' });
    }
  }, [isOpen, reset]);

  const handleFormSubmit = (data: InviteMemberSchema) => {
    onSubmit(data);
  };

  return (
    <Dialog isOpen={isOpen} onClose={onClose} size="md">
      <DialogHeader>
        <DialogTitle>Undang Anggota Tim</DialogTitle>
        <DialogDescription>
          Kirimkan tautan undangan bergabung ke rekan tim Anda via email.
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

          <FormField id="invite-email-input" isError={!!errors.email} isRequired>
            <FieldLabel>Alamat Email</FieldLabel>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <Input
                id="invite-email-input"
                type="email"
                autoComplete="email"
                placeholder="rekan@perusahaan.com"
                className="pl-9"
                disabled={isLoading}
                aria-invalid={errors.email ? 'true' : 'false'}
                {...register('email')}
              />
            </div>
            <FieldError>{errors.email?.message}</FieldError>
          </FormField>

          <FormField id="invite-role-select" isError={!!errors.role} isRequired>
            <FieldLabel>Peran dalam Organisasi</FieldLabel>
            <div className="relative">
              <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none z-10" />
              <Select
                id="invite-role-select"
                disabled={isLoading}
                className="pl-9"
                {...register('role')}
                options={[
                  { value: 'client_member', label: 'Anggota Tim (client_member) - Mengelola backlog' },
                  { value: 'client_owner', label: 'Pemilik (client_owner) - Akses penuh tim & profil' },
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
            disabled={isLoading}
            className="cursor-pointer"
          >
            Kirim Undangan
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};

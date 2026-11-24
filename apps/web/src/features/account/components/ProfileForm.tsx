import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { User, Mail, CheckCircle2, AlertCircle } from 'lucide-react';
import { profileSchema, type ProfileSchema } from '../schemas/account.schema';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { FormField, FieldLabel, FieldError } from '@/shared/ui/form-field';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/shared/ui/card';

export interface ProfileFormProps {
  initialName?: string;
  email?: string;
  onSubmit: (values: ProfileSchema) => void;
  isLoading: boolean;
  successMessage?: string | null;
  errorMessage?: string | null;
}

export const ProfileForm: React.FC<ProfileFormProps> = ({
  initialName = '',
  email = '',
  onSubmit,
  isLoading,
  successMessage,
  errorMessage,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<ProfileSchema>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: initialName,
    },
  });

  React.useEffect(() => {
    reset({ name: initialName });
  }, [initialName, reset]);

  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle className="text-lg font-bold text-text">Informasi Profil</CardTitle>
        <CardDescription className="text-sm text-text-muted">
          Perbarui nama tampilan akun dan identitas Anda di GiLabs Portal.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {successMessage && (
          <div
            role="status"
            className="mb-4 flex items-start gap-3 p-3 text-sm rounded-md bg-success/10 border border-success/30 text-success"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">{successMessage}</div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-3 p-3 text-sm rounded-md bg-danger/10 border border-danger/30 text-danger"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">{errorMessage}</div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormField id="profile-email">
            <FieldLabel>Alamat Email</FieldLabel>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <Input
                id="profile-email"
                type="email"
                value={email}
                disabled
                readOnly
                className="pl-9 bg-surface-raised opacity-75 cursor-not-allowed"
              />
            </div>
            <p className="text-xs text-text-muted mt-1">
              Alamat email merupakan identitas akun Anda dan tidak dapat diubah secara langsung.
            </p>
          </FormField>

          <FormField id="profile-name" isError={!!errors.name} isRequired>
            <FieldLabel>Nama Lengkap</FieldLabel>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <Input
                id="profile-name"
                type="text"
                autoComplete="name"
                placeholder="Nama Lengkap Anda"
                className="pl-9"
                disabled={isLoading}
                aria-invalid={errors.name ? 'true' : 'false'}
                {...register('name')}
              />
            </div>
            <FieldError>{errors.name?.message}</FieldError>
          </FormField>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              className="cursor-pointer"
              isLoading={isLoading}
              disabled={isLoading || !isDirty}
            >
              Simpan Profil
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

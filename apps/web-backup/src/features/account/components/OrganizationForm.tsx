import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, CheckCircle2, AlertCircle, ShieldAlert } from 'lucide-react';
import { organizationSchema, type OrganizationSchema } from '../schemas/account.schema';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { FormField, FieldLabel, FieldError } from '@/shared/ui/form-field';
import { Badge } from '@/shared/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/shared/ui/card';

export interface OrganizationFormProps {
  initialName?: string;
  slug?: string;
  slotLimit?: number;
  canUpdate: boolean;
  onSubmit: (values: OrganizationSchema) => void;
  isLoading: boolean;
  successMessage?: string | null;
  errorMessage?: string | null;
}

export const OrganizationForm: React.FC<OrganizationFormProps> = ({
  initialName = '',
  slug = '',
  slotLimit = 1,
  canUpdate,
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
  } = useForm<OrganizationSchema>({
    resolver: zodResolver(organizationSchema),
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
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-bold text-text">Profil Usaha / Organisasi</CardTitle>
          <Badge variant="secondary" size="sm">
            {slotLimit} Slot Task
          </Badge>
        </div>
        <CardDescription className="text-sm text-text-muted">
          Kelola informasi identitas usaha yang terdaftar pada sistem GiLabs.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {!canUpdate && (
          <div
            role="note"
            className="mb-4 flex items-start gap-3 p-3 text-sm rounded-md bg-warning/10 border border-warning/30 text-warning"
          >
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">
              Hanya pemilik organisasi (<span className="font-semibold">client_owner</span>) yang
              memiliki wewenang untuk mengubah nama usaha.
            </div>
          </div>
        )}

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
          <FormField id="org-slug">
            <FieldLabel>Identifier / Slug Organisasi</FieldLabel>
            <Input
              id="org-slug"
              type="text"
              value={slug}
              disabled
              readOnly
              className="bg-surface-raised opacity-75 cursor-not-allowed font-mono text-sm"
            />
            <p className="text-xs text-text-muted mt-1">
              Slug dibuat otomatis oleh sistem saat pendaftaran dan bersifat permanen.
            </p>
          </FormField>

          <FormField id="org-name" isError={!!errors.name} isRequired>
            <FieldLabel>Nama Usaha / Perusahaan</FieldLabel>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <Input
                id="org-name"
                type="text"
                placeholder="Nama Perusahaan"
                className="pl-9"
                disabled={isLoading || !canUpdate}
                aria-invalid={errors.name ? 'true' : 'false'}
                {...register('name')}
              />
            </div>
            <FieldError>{errors.name?.message}</FieldError>
          </FormField>

          {canUpdate && (
            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                className="cursor-pointer"
                isLoading={isLoading}
                disabled={isLoading || !isDirty}
              >
                Simpan Nama Usaha
              </Button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
};

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Eye, EyeOff, User, Building, AlertCircle, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { acceptInviteSchema, type AcceptInviteSchema } from '../schemas/auth.schema';
import type { InvitePreview } from '../types/auth.types';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { FormField, FieldLabel, FieldDescription, FieldError } from '@/shared/ui/form-field';
import { Badge } from '@/shared/ui/badge';
import { Skeleton } from '@/shared/ui/skeleton';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/shared/ui/card';

export interface AcceptInviteFormProps {
  preview: InvitePreview | null;
  isLoadingPreview: boolean;
  previewError?: string | null;
  onSubmit: (values: AcceptInviteSchema) => void;
  isSubmitting: boolean;
  submitError?: string | null;
}

export const AcceptInviteForm: React.FC<AcceptInviteFormProps> = ({
  preview,
  isLoadingPreview,
  previewError,
  onSubmit,
  isSubmitting,
  submitError,
}) => {
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AcceptInviteSchema>({
    resolver: zodResolver(acceptInviteSchema),
    defaultValues: {
      name: '',
      password: '',
      confirm_password: '',
    },
  });

  if (isLoadingPreview) {
    return (
      <Card className="w-full shadow-lg border-border p-6 space-y-4">
        <Skeleton className="h-8 w-3/4 mx-auto" />
        <Skeleton className="h-4 w-1/2 mx-auto" />
        <div className="space-y-3 pt-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </Card>
    );
  }

  if (previewError || !preview) {
    return (
      <Card className="w-full shadow-lg border-border">
        <CardContent className="pt-8 pb-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-danger/10 text-danger flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-text">Undangan Tidak Valid</h2>
          <p className="text-sm text-text-muted max-w-sm mx-auto">
            {previewError || 'Tautan undangan tidak ditemukan atau telah kedaluwarsa. Silakan hubungi admin tim Anda.'}
          </p>
          <div className="pt-2">
            <Link to="/login" className="inline-block cursor-pointer">
              <Button variant="secondary" className="cursor-pointer">Kembali ke Halaman Masuk</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  const roleLabel = preview.role === 'client_owner' ? 'Pemilik Organisasi' : 'Anggota Tim';

  return (
    <Card className="w-full shadow-lg border-border">
      <CardHeader className="text-center pb-2">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
            <Building className="w-4 h-4" />
          </div>
          <span className="font-semibold text-text">{preview.org_name}</span>
          <Badge variant="secondary" size="sm">
            {roleLabel}
          </Badge>
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight text-text">
          Terima Undangan
        </CardTitle>
        <CardDescription className="text-sm text-text-muted mt-1">
          Lengkapi data diri Anda untuk bergabung ke organisasi ini.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {submitError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-3 p-3 text-sm rounded-md bg-danger/10 border border-danger/30 text-danger"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">{submitError}</div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormField id="invite-email">
            <FieldLabel>Email Akun</FieldLabel>
            <Input
              id="invite-email"
              type="email"
              value={preview.email}
              disabled
              readOnly
              className="bg-surface-raised cursor-not-allowed opacity-80"
            />
          </FormField>

          <FormField id="name" isError={!!errors.name} isRequired>
            <FieldLabel>Nama Lengkap</FieldLabel>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <Input
                id="name"
                type="text"
                autoComplete="name"
                placeholder="Nama Anda"
                className="pl-9"
                disabled={isSubmitting}
                aria-invalid={errors.name ? 'true' : 'false'}
                {...register('name')}
              />
            </div>
            <FieldError>{errors.name?.message}</FieldError>
          </FormField>

          <FormField id="password" isError={!!errors.password} isRequired>
            <FieldLabel>Kata Sandi Baru</FieldLabel>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="••••••••••••"
                className="pl-9 pr-10"
                disabled={isSubmitting}
                aria-invalid={errors.password ? 'true' : 'false'}
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text cursor-pointer p-1 rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                tabIndex={0}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <FieldDescription>Minimal 10 karakter</FieldDescription>
            <FieldError>{errors.password?.message}</FieldError>
          </FormField>

          <FormField id="confirm_password" isError={!!errors.confirm_password} isRequired>
            <FieldLabel>Konfirmasi Kata Sandi</FieldLabel>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <Input
                id="confirm_password"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="••••••••••••"
                className="pl-9 pr-10"
                disabled={isSubmitting}
                aria-invalid={errors.confirm_password ? 'true' : 'false'}
                {...register('confirm_password')}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text cursor-pointer p-1 rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label={showConfirm ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                tabIndex={0}
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <FieldError>{errors.confirm_password?.message}</FieldError>
          </FormField>

          <Button
            type="submit"
            className="w-full mt-2 cursor-pointer"
            size="lg"
            isLoading={isSubmitting}
            disabled={isSubmitting}
          >
            Terima Undangan & Buat Akun
            <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import { changePasswordSchema, type ChangePasswordSchema } from '../schemas/account.schema';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { FormField, FieldLabel, FieldDescription, FieldError } from '@/shared/ui/form-field';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/shared/ui/card';

export interface ChangePasswordFormProps {
  onSubmit: (values: ChangePasswordSchema) => void;
  isLoading: boolean;
  successMessage?: string | null;
  errorMessage?: string | null;
}

export const ChangePasswordForm: React.FC<ChangePasswordFormProps> = ({
  onSubmit,
  isLoading,
  successMessage,
  errorMessage,
}) => {
  const [showCurrent, setShowCurrent] = React.useState(false);
  const [showNew, setShowNew] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ChangePasswordSchema>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      current_password: '',
      new_password: '',
      confirm_password: '',
    },
  });

  const handleFormSubmit = (data: ChangePasswordSchema) => {
    onSubmit(data);
    reset();
  };

  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle className="text-lg font-bold text-text">Keamanan & Kata Sandi</CardTitle>
        <CardDescription className="text-sm text-text-muted">
          Perbarui kata sandi Anda secara berkala untuk menjaga keamanan akun.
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

        <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
          <FormField id="current_password" isError={!!errors.current_password} isRequired>
            <FieldLabel>Kata Sandi Saat Ini</FieldLabel>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <Input
                id="current_password"
                type={showCurrent ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••••••"
                className="pl-9 pr-10"
                disabled={isLoading}
                aria-invalid={errors.current_password ? 'true' : 'false'}
                {...register('current_password')}
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text cursor-pointer p-1 rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label={showCurrent ? 'Sembunyikan kata sandi saat ini' : 'Tampilkan kata sandi saat ini'}
                tabIndex={0}
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <FieldError>{errors.current_password?.message}</FieldError>
          </FormField>

          <FormField id="new_password" isError={!!errors.new_password} isRequired>
            <FieldLabel>Kata Sandi Baru</FieldLabel>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <Input
                id="new_password"
                type={showNew ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="••••••••••••"
                className="pl-9 pr-10"
                disabled={isLoading}
                aria-invalid={errors.new_password ? 'true' : 'false'}
                {...register('new_password')}
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text cursor-pointer p-1 rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label={showNew ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'}
                tabIndex={0}
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <FieldDescription>Minimal 10 karakter</FieldDescription>
            <FieldError>{errors.new_password?.message}</FieldError>
          </FormField>

          <FormField id="confirm_password" isError={!!errors.confirm_password} isRequired>
            <FieldLabel>Konfirmasi Kata Sandi Baru</FieldLabel>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <Input
                id="confirm_password"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="••••••••••••"
                className="pl-9 pr-10"
                disabled={isLoading}
                aria-invalid={errors.confirm_password ? 'true' : 'false'}
                {...register('confirm_password')}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text cursor-pointer p-1 rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label={showConfirm ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'}
                tabIndex={0}
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <FieldError>{errors.confirm_password?.message}</FieldError>
          </FormField>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              className="cursor-pointer"
              isLoading={isLoading}
              disabled={isLoading}
            >
              Perbarui Kata Sandi
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

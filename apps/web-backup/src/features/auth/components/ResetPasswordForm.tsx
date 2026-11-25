import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { resetPasswordSchema, type ResetPasswordSchema } from '../schemas/auth.schema';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { FormField, FieldLabel, FieldDescription, FieldError } from '@/shared/ui/form-field';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/shared/ui/card';

export interface ResetPasswordFormProps {
  onSubmit: (values: ResetPasswordSchema) => void;
  isLoading: boolean;
  isSuccess: boolean;
  token?: string | null;
  successMessage?: string | null;
  errorMessage?: string | null;
  loginHref?: string;
}

export const ResetPasswordForm: React.FC<ResetPasswordFormProps> = ({
  onSubmit,
  isLoading,
  isSuccess,
  token,
  successMessage,
  errorMessage,
  loginHref = '/login',
}) => {
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordSchema>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      new_password: '',
      confirm_password: '',
    },
  });

  if (!token) {
    return (
      <Card className="w-full shadow-lg border-border">
        <CardContent className="pt-8 pb-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-danger/10 text-danger flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-text">Tautan Tidak Valid</h2>
          <p className="text-sm text-text-muted max-w-sm mx-auto">
            Token pemulihan kata sandi tidak ditemukan pada tautan ini. Silakan ajukan permintaan baru.
          </p>
          <div className="pt-2">
            <Link to="/auth/forgot-password" className="inline-block cursor-pointer">
              <Button variant="secondary" className="cursor-pointer">Minta Tautan Baru</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isSuccess) {
    return (
      <Card className="w-full shadow-lg border-border">
        <CardContent className="pt-8 pb-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-text">Kata Sandi Diperbarui</h2>
          <p className="text-sm text-text-muted max-w-sm mx-auto leading-relaxed">
            {successMessage || 'Kata sandi Anda berhasil diperbarui. Silakan masuk menggunakan kata sandi baru.'}
          </p>
          <div className="pt-2">
            <Link to={loginHref} className="inline-block cursor-pointer">
              <Button className="flex items-center gap-2 cursor-pointer">
                Masuk Sekarang
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full shadow-lg border-border">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-2xl font-bold tracking-tight text-text">
          Atur Ulang Kata Sandi
        </CardTitle>
        <CardDescription className="text-sm text-text-muted mt-1">
          Buat kata sandi baru minimal 10 karakter untuk akun Anda.
        </CardDescription>
      </CardHeader>

      <CardContent>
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
          <FormField id="new_password" isError={!!errors.new_password} isRequired>
            <FieldLabel>Kata Sandi Baru</FieldLabel>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <Input
                id="new_password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="••••••••••••"
                className="pl-9 pr-10"
                disabled={isLoading}
                aria-invalid={errors.new_password ? 'true' : 'false'}
                {...register('new_password')}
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
            isLoading={isLoading}
            disabled={isLoading}
          >
            Simpan Kata Sandi Baru
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { forgotPasswordSchema, type ForgotPasswordSchema } from '../schemas/auth.schema';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { FormField, FieldLabel, FieldError } from '@/shared/ui/form-field';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/shared/ui/card';

export interface ForgotPasswordFormProps {
  onSubmit: (values: ForgotPasswordSchema) => void;
  isLoading: boolean;
  isSuccess: boolean;
  successMessage?: string | null;
  errorMessage?: string | null;
  loginHref?: string;
}

export const ForgotPasswordForm: React.FC<ForgotPasswordFormProps> = ({
  onSubmit,
  isLoading,
  isSuccess,
  successMessage,
  errorMessage,
  loginHref = '/login',
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordSchema>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  if (isSuccess) {
    return (
      <Card className="w-full shadow-lg border-border">
        <CardContent className="pt-8 pb-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-text">Periksa Email Anda</h2>
          <p className="text-sm text-text-muted max-w-sm mx-auto leading-relaxed">
            {successMessage ||
              'Instruksi untuk mengatur ulang kata sandi telah dikirimkan ke email Anda jika terdaftar.'}
          </p>
          <div className="pt-2">
            <Link to={loginHref} className="inline-block cursor-pointer">
              <Button variant="secondary" className="flex items-center gap-2 cursor-pointer">
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Halaman Masuk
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
          Lupa Kata Sandi
        </CardTitle>
        <CardDescription className="text-sm text-text-muted mt-1">
          Masukkan alamat email Anda untuk menerima instruksi pemulihan akun.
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
          <FormField id="email" isError={!!errors.email} isRequired>
            <FieldLabel>Alamat Email Terdaftar</FieldLabel>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                placeholder="nama@perusahaan.com"
                className="pl-9"
                disabled={isLoading}
                aria-invalid={errors.email ? 'true' : 'false'}
                {...register('email')}
              />
            </div>
            <FieldError>{errors.email?.message}</FieldError>
          </FormField>

          <Button
            type="submit"
            className="w-full mt-2 cursor-pointer"
            size="lg"
            isLoading={isLoading}
            disabled={isLoading}
          >
            Kirim Tautan Pemulihan
          </Button>

          <div className="text-center pt-2">
            <Link
              to={loginHref}
              className="text-xs font-medium text-text-muted hover:text-text inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke halaman masuk
            </Link>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

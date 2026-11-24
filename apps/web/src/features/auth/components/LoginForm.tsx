import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock, Mail, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { loginSchema, type LoginSchema } from '../schemas/auth.schema';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { FormField, FieldLabel, FieldError } from '@/shared/ui/form-field';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/shared/ui/card';

export interface LoginFormProps {
  onSubmit: (values: LoginSchema) => void;
  isLoading: boolean;
  errorMessage?: string | null;
  onClearError?: () => void;
  forgotPasswordHref?: string;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  onSubmit,
  isLoading,
  errorMessage,
  onClearError,
  forgotPasswordHref = '/auth/forgot-password',
}) => {
  const [showPassword, setShowPassword] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginSchema>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const handleFormSubmit = (data: LoginSchema) => {
    onClearError?.();
    onSubmit(data);
  };

  return (
    <Card className="w-full shadow-lg border-border">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-2xl font-bold tracking-tight text-text">
          Masuk ke Akun
        </CardTitle>
        <CardDescription className="text-sm text-text-muted mt-1">
          Masukkan email dan kata sandi Anda untuk mengakses GiLabs Portal.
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

        <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
          <FormField id="email" isError={!!errors.email} isRequired>
            <FieldLabel>Alamat Email</FieldLabel>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <Input
                id="email"
                type="email"
                autoComplete="username"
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

          <FormField id="password" isError={!!errors.password} isRequired>
            <FieldLabel>Kata Sandi</FieldLabel>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••••••"
                className="pl-9 pr-10"
                disabled={isLoading}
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
            <FieldError>{errors.password?.message}</FieldError>
          </FormField>

          <div className="flex items-center justify-end">
            <Link
              to={forgotPasswordHref}
              className="text-xs font-medium text-primary hover:underline cursor-pointer"
            >
              Lupa kata sandi?
            </Link>
          </div>

          <Button
            type="submit"
            className="w-full mt-2 cursor-pointer"
            size="lg"
            isLoading={isLoading}
            disabled={isLoading}
          >
            Masuk
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

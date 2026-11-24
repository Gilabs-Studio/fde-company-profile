import * as React from 'react';
import { LoginForm, useLogin } from '@/features/auth';

export const LoginPage: React.FC = () => {
  const { login, isLoading, authError, clearError } = useLogin();

  return (
    <LoginForm
      onSubmit={login}
      isLoading={isLoading}
      errorMessage={authError}
      onClearError={clearError}
      forgotPasswordHref="/auth/forgot-password"
    />
  );
};

export default LoginPage;

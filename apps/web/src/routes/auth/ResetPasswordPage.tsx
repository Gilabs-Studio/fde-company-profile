import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { ResetPasswordForm, useResetPassword, type ResetPasswordSchema } from '@/features/auth';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const { resetPassword, isLoading, isSuccess, successMessage, errorMessage } =
    useResetPassword();

  const handleSubmit = (values: ResetPasswordSchema) => {
    if (!token) return;
    resetPassword({
      token,
      new_password: values.new_password,
    });
  };

  return (
    <ResetPasswordForm
      onSubmit={handleSubmit}
      isLoading={isLoading}
      isSuccess={isSuccess}
      token={token}
      successMessage={successMessage}
      errorMessage={errorMessage}
      loginHref="/login"
    />
  );
};

export default ResetPasswordPage;

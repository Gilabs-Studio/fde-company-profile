import * as React from 'react';
import { ForgotPasswordForm, useForgotPassword } from '@/features/auth';

export const ForgotPasswordPage: React.FC = () => {
  const { sendResetLink, isLoading, isSuccess, successMessage, errorMessage } =
    useForgotPassword();

  return (
    <ForgotPasswordForm
      onSubmit={sendResetLink}
      isLoading={isLoading}
      isSuccess={isSuccess}
      successMessage={successMessage}
      errorMessage={errorMessage}
      loginHref="/login"
    />
  );
};

export default ForgotPasswordPage;

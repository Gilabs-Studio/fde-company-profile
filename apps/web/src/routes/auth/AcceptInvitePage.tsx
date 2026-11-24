import * as React from 'react';
import { useSearchParams, useParams } from 'react-router-dom';
import { AcceptInviteForm, useAcceptInvite, type AcceptInviteSchema } from '@/features/auth';

export const AcceptInvitePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { token: routeToken } = useParams<{ token?: string }>();
  const token = searchParams.get('token') || routeToken || '';

  const {
    preview,
    isLoadingPreview,
    previewError,
    acceptInvite,
    isSubmitting,
    submitError,
  } = useAcceptInvite(token);

  const handleSubmit = (values: AcceptInviteSchema) => {
    if (!token) return;
    acceptInvite({
      token,
      name: values.name,
      password: values.password,
    });
  };

  return (
    <AcceptInviteForm
      preview={preview}
      isLoadingPreview={isLoadingPreview}
      previewError={previewError}
      onSubmit={handleSubmit}
      isSubmitting={isSubmitting}
      submitError={submitError}
    />
  );
};

export default AcceptInvitePage;

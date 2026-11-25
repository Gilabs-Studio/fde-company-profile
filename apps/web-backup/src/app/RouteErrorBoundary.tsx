import * as React from 'react';
import { useRouteError, isRouteErrorResponse } from 'react-router-dom';
import { ForbiddenPage, NotFoundPage, ServerErrorPage } from './ErrorPages';

export const RouteErrorBoundary: React.FC = () => {
  const error = useRouteError();

  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      return <NotFoundPage />;
    }
    if (error.status === 403) {
      return <ForbiddenPage />;
    }
  }

  return <ServerErrorPage error={error} />;
};

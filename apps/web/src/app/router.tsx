import * as React from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import { AppLayout } from './AppLayout';
import { AuthLayout } from './AuthLayout';
import { RouteErrorBoundary } from './RouteErrorBoundary';
import { PageFallback } from './PageFallback';
import { NotFoundPage } from './ErrorPages';
import { RequireAuth, RequirePermission } from './session';

// Lazy-loaded routes
const HomePage = React.lazy(() => import('@/routes/HomePage'));
const ExamplePage = React.lazy(() => import('@/routes/ExamplePage'));
const AccountPage = React.lazy(() => import('@/routes/AccountPage'));
const TeamPage = React.lazy(() => import('@/routes/TeamPage'));

const LoginPage = React.lazy(() => import('@/routes/auth/LoginPage'));
const ForgotPasswordPage = React.lazy(() => import('@/routes/auth/ForgotPasswordPage'));
const ResetPasswordPage = React.lazy(() => import('@/routes/auth/ResetPasswordPage'));
const AcceptInvitePage = React.lazy(() => import('@/routes/auth/AcceptInvitePage'));

const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/dev/ui',
        lazy: async () => {
          const { UIGalleryPage } = await import('@/routes/dev/UIGalleryPage');
          return { Component: UIGalleryPage };
        },
      },
    ]
  : [];

export const router = createBrowserRouter([
  // Public Auth Routes (AuthLayout)
  {
    element: <AuthLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        path: '/login',
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <LoginPage />
          </React.Suspense>
        ),
      },
      {
        path: '/auth/forgot-password',
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <ForgotPasswordPage />
          </React.Suspense>
        ),
      },
      {
        path: '/auth/reset-password',
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <ResetPasswordPage />
          </React.Suspense>
        ),
      },
      {
        path: '/auth/invite',
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <AcceptInvitePage />
          </React.Suspense>
        ),
      },
      {
        path: '/auth/invites/:token',
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <AcceptInvitePage />
          </React.Suspense>
        ),
      },
    ],
  },

  // Protected App Routes (AppLayout with RequireAuth)
  {
    path: '/',
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        index: true,
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <HomePage />
          </React.Suspense>
        ),
      },
      {
        path: 'example',
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <ExamplePage />
          </React.Suspense>
        ),
      },
      {
        path: 'account',
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <AccountPage />
          </React.Suspense>
        ),
      },
      {
        path: 'team',
        element: (
          <RequirePermission permission="team:manage">
            <React.Suspense fallback={<PageFallback />}>
              <TeamPage />
            </React.Suspense>
          </RequirePermission>
        ),
      },
      ...devRoutes,
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]);

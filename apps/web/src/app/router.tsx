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
const DeliveryReleasesPage = React.lazy(() => import('@/routes/releases/ReleasesPage')); // delivery
const DeliveryDetailPage = React.lazy(() => import('@/routes/releases/ReleaseDetailPage')); // delivery
const RequestsPage = React.lazy(() => import('@/routes/RequestsPage')); // backlog
const BillingPage = React.lazy(() => import('@/routes/BillingPage')); // billing
const AccountNotificationsPage = React.lazy(() => import('@/routes/account/AccountNotificationsPage'));

// Admin / Staff Console Routes
const AdminLayout = React.lazy(() => import('@/routes/admin/AdminLayout'));
const ActionQueuePage = React.lazy(() => import('@/routes/admin/ActionQueuePage'));
const ClientsListPage = React.lazy(() => import('@/routes/admin/ClientsListPage'));
const ClientDetailPage = React.lazy(() => import('@/routes/admin/ClientDetailPage'));
const AuditLogsPage = React.lazy(() => import('@/routes/admin/AuditLogsPage'));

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
        path: 'account/notifications',
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <AccountNotificationsPage />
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
      {
        path: 'releases', // delivery
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <DeliveryReleasesPage />
          </React.Suspense>
        ),
      },
      {
        path: 'releases/:id', // delivery
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <DeliveryDetailPage />
          </React.Suspense>
        ),
      },
      { path: 'requests', element: <React.Suspense fallback={<PageFallback />}><RequestsPage /></React.Suspense> }, // backlog
      { path: 'backlog', element: <React.Suspense fallback={<PageFallback />}><RequestsPage /></React.Suspense> }, // backlog
      { path: 'billing', element: <React.Suspense fallback={<PageFallback />}><BillingPage /></React.Suspense> }, // billing
      ...devRoutes,
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },

  // Staff Console Routes (AdminLayout with RequireAuth)
  {
    path: '/admin',
    element: (
      <RequireAuth>
        <React.Suspense fallback={<PageFallback />}>
          <AdminLayout />
        </React.Suspense>
      </RequireAuth>
    ),
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        index: true,
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <ActionQueuePage />
          </React.Suspense>
        ),
      },
      {
        path: 'clients',
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <ClientsListPage />
          </React.Suspense>
        ),
      },
      {
        path: 'clients/:id',
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <ClientDetailPage />
          </React.Suspense>
        ),
      },
      {
        path: 'audit-logs',
        element: (
          <React.Suspense fallback={<PageFallback />}>
            <AuditLogsPage />
          </React.Suspense>
        ),
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]);

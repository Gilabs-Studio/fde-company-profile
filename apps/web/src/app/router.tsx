import * as React from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import { AppLayout } from './AppLayout';
import { RouteErrorBoundary } from './RouteErrorBoundary';
import { PageFallback } from './PageFallback';
import { NotFoundPage } from './ErrorPages';

const HomePage = React.lazy(() => import('@/routes/HomePage'));
const ExamplePage = React.lazy(() => import('@/routes/ExamplePage'));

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
  {
    path: '/',
    element: <AppLayout />,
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
      ...devRoutes,
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]);

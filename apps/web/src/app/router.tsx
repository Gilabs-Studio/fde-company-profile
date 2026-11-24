import * as React from 'react';
import { createBrowserRouter } from 'react-router-dom';

const HomePage = React.lazy(() => import('@/routes/HomePage'));
const ExamplePage = React.lazy(() => import('@/routes/ExamplePage'));

const PageFallback: React.FC = () => (
  <div className="min-h-screen bg-surface p-8 space-y-4">
    <div className="h-8 w-1/4 bg-surface-raised rounded animate-pulse" />
    <div className="h-4 w-1/2 bg-surface-raised rounded animate-pulse" />
    <div className="h-48 w-full bg-surface-raised rounded-lg animate-pulse" />
  </div>
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <React.Suspense fallback={<PageFallback />}>
        <HomePage />
      </React.Suspense>
    ),
  },
  {
    path: '/example',
    element: (
      <React.Suspense fallback={<PageFallback />}>
        <ExamplePage />
      </React.Suspense>
    ),
  },
]);

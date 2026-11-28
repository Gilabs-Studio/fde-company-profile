"use client";

import { RequireAuth } from '@/app/session';
import { AppsPage } from '@/routes/AppsPage';

export default function Page() {
  return (
    <RequireAuth>
      <AppsPage />
    </RequireAuth>
  );
}

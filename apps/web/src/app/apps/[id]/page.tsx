"use client";

import * as React from 'react';
import { RequireAuth } from '@/app/session';
import { AppDetailPage } from '@/routes/AppDetailPage';

export default function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = React.use(params);
  return (
    <RequireAuth>
      <AppDetailPage id={id} />
    </RequireAuth>
  );
}

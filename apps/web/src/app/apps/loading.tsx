import { AppShell } from '@/components/layout/AppShell';
import { AppsPageSkeleton } from '@/components/layout/PageSkeletons';

export default function Loading() {
  return (
    <AppShell>
      <AppsPageSkeleton />
    </AppShell>
  );
}

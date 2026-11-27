import { AppShell } from "@/components/layout/AppShell";
import { DashboardPageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell>
      <DashboardPageSkeleton />
    </AppShell>
  );
}

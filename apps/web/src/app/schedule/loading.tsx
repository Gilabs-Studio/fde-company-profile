import { AppShell } from "@/components/layout/AppShell";
import { SchedulePageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell staffOverviewMode>
      <SchedulePageSkeleton />
    </AppShell>
  );
}

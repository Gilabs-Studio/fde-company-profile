import { AppShell } from "@/components/layout/AppShell";
import { AdminActivityLogsPageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell isStaff staffOverviewMode>
      <AdminActivityLogsPageSkeleton />
    </AppShell>
  );
}

import { AppShell } from "@/components/layout/AppShell";
import { AdminDevelopersPageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell isStaff staffOverviewMode>
      <AdminDevelopersPageSkeleton />
    </AppShell>
  );
}

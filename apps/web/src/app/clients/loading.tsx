import { AppShell } from "@/components/layout/AppShell";
import { ClientsPageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell staffOverviewMode>
      <ClientsPageSkeleton />
    </AppShell>
  );
}

import { AppShell } from "@/components/layout/AppShell";
import { AssetsPageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell staffOverviewMode>
      <AssetsPageSkeleton />
    </AppShell>
  );
}

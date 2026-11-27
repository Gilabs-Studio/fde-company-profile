import { AppShell } from "@/components/layout/AppShell";
import { ReleasesPageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell>
      <ReleasesPageSkeleton />
    </AppShell>
  );
}

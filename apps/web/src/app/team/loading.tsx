import { AppShell } from "@/components/layout/AppShell";
import { TeamPageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell>
      <TeamPageSkeleton />
    </AppShell>
  );
}

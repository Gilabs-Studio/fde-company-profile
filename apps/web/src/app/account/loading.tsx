import { AppShell } from "@/components/layout/AppShell";
import { AccountPageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell>
      <AccountPageSkeleton />
    </AppShell>
  );
}

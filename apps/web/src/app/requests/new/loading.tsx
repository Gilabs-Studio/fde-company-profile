import { AppShell } from "@/components/layout/AppShell";
import { RequestFormPageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell>
      <RequestFormPageSkeleton />
    </AppShell>
  );
}

import { AppShell } from "@/components/layout/AppShell";
import { ClientDetailPageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell>
      <ClientDetailPageSkeleton />
    </AppShell>
  );
}

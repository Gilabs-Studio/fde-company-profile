import { AppShell } from "@/components/layout/AppShell";
import { BillingPageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell>
      <BillingPageSkeleton />
    </AppShell>
  );
}

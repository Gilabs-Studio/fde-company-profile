import { AppShell } from "@/components/layout/AppShell";
import { NotificationsPageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell>
      <NotificationsPageSkeleton />
    </AppShell>
  );
}

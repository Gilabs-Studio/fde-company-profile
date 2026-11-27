import { AppShell } from "@/components/layout/AppShell";
import { AdminFeedbackPageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell isStaff>
      <AdminFeedbackPageSkeleton />
    </AppShell>
  );
}

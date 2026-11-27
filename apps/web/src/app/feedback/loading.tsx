import { AppShell } from "@/components/layout/AppShell";
import { FeedbackPageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell>
      <FeedbackPageSkeleton />
    </AppShell>
  );
}

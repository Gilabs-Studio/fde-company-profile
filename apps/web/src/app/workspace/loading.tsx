import { AppShell } from "@/components/layout/AppShell";
import { WorkspacePageSkeleton } from "@/components/layout/PageSkeletons";

export default function Loading() {
  return (
    <AppShell fullHeight>
      <WorkspacePageSkeleton />
    </AppShell>
  );
}

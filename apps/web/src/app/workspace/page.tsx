"use client";

import { RequireAuth } from "@/app/session";
import { WorkspacePage } from "@/routes/WorkspacePage";

export default function Page() {
  return (
    <RequireAuth>
      <WorkspacePage />
    </RequireAuth>
  );
}

"use client";

import { RequireAuth } from "@/app/session";
import { SchedulePage } from "@/routes/SchedulePage";

export default function Page() {
  return (
    <RequireAuth>
      <SchedulePage />
    </RequireAuth>
  );
}

"use client";

import { RequireAuth, RequireRole } from "@/app/session";
import { AdminActivityLogsPage } from "@/routes/AdminActivityLogsPage";

export default function Page() {
  return (
    <RequireAuth>
      <RequireRole roles={["staff_admin"]}>
        <AdminActivityLogsPage />
      </RequireRole>
    </RequireAuth>
  );
}

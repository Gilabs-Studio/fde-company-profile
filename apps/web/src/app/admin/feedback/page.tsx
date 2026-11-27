"use client";

import { RequireAuth, RequireRole } from "@/app/session";
import { AdminFeedbackPage } from "@/routes/AdminFeedbackPage";

export default function Page() {
  return (
    <RequireAuth>
      <RequireRole roles={["staff_admin"]}>
        <AdminFeedbackPage />
      </RequireRole>
    </RequireAuth>
  );
}

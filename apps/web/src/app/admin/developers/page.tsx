"use client";

import { RequireAuth, RequireRole } from "@/app/session";
import { AdminDevelopersPage } from "@/routes/AdminDevelopersPage";

export default function Page() {
  return (
    <RequireAuth>
      <RequireRole roles={["staff_admin"]}>
        <AdminDevelopersPage />
      </RequireRole>
    </RequireAuth>
  );
}

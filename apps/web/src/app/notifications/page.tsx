"use client";

import { RequireAuth } from "@/app/session";
import { NotificationsPage } from "@/routes/NotificationsPage";

export default function Page() {
  return (
    <RequireAuth>
      <NotificationsPage />
    </RequireAuth>
  );
}

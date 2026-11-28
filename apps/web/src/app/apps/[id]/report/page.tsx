"use client";

import { RequireAuth } from "@/app/session";
import { AppReportPage } from "@/routes/AppReportPage";

export default function AppReportRoute() {
  return (
    <RequireAuth>
      <AppReportPage />
    </RequireAuth>
  );
}

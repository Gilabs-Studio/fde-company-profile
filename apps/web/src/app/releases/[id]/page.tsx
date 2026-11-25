"use client";

import { RequireAuth } from "@/app/session";
import { ReleaseDetailPage } from "@/routes/releases/ReleaseDetailPage";

export default function Page() {
  return (
    <RequireAuth>
      <ReleaseDetailPage />
    </RequireAuth>
  );
}

"use client";

import { RequireAuth } from "@/app/session";
import { FeedbackPage } from "@/routes/FeedbackPage";

export default function Page() {
  return (
    <RequireAuth>
      <FeedbackPage />
    </RequireAuth>
  );
}

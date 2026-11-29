"use client";

import { RequireAuth } from "@/app/session";
import { NewConsultationPage } from "@/routes/ConsultationPage";

export default function Page() {
  return (
    <RequireAuth>
      <NewConsultationPage />
    </RequireAuth>
  );
}

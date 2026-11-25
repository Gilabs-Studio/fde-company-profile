"use client";

import * as React from "react";
import { ResetPasswordPage } from "@/routes/auth/ResetPasswordPage";

export default function Page() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-background" />}>
      <ResetPasswordPage />
    </React.Suspense>
  );
}

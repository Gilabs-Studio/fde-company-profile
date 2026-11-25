"use client";

import * as React from "react";
import { SignUpPage } from "@/routes/auth/SignUpPage";

export default function Page() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-background" />}>
      <SignUpPage />
    </React.Suspense>
  );
}

"use client";

import * as React from "react";
import { AcceptInvitePage } from "@/routes/auth/AcceptInvitePage";

export default function Page() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AcceptInvitePage />
    </React.Suspense>
  );
}

"use client";

import * as React from "react";
import { RequireAuth } from "@/app/session";
import { ConsultationDetailPage } from "@/routes/ConsultationPage";

export default function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = React.use(params);
  return (
    <RequireAuth>
      <ConsultationDetailPage id={id} />
    </RequireAuth>
  );
}

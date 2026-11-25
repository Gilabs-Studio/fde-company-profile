"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { AcceptInviteForm, useAuth, useInvitePreview } from "@/features/auth";

export function AcceptInvitePage() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const { data: preview, isLoading: isPreviewLoading, isError: isPreviewError } =
    useInvitePreview(token);
  const { acceptInvite, isAcceptingInvite, acceptInviteError } = useAuth();

  return (
    <AcceptInviteForm
      token={token}
      preview={preview}
      isPreviewLoading={isPreviewLoading}
      isPreviewError={isPreviewError}
      onSubmit={acceptInvite}
      isSubmitting={isAcceptingInvite}
      error={acceptInviteError}
    />
  );
}

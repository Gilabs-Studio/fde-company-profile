"use client";

import * as React from "react";
import { LandingHeader } from "@/features/landing";
import {
  BLOG_CATEGORIES,
  BlogIndexView,
  useBlogIndexPage,
} from "@/features/blog";
import { useSession } from "@/app/session";

export function BlogIndexPage() {
  const state = useBlogIndexPage();
  const { status, user, logoutStub } = useSession();

  return (
    <BlogIndexView
      header={
        <LandingHeader
          headerSurface={state.headerSurface}
          positionMode="fixed"
          activePath="/blog"
          isAuthenticated={status === "authenticated"}
          user={user}
          onLogout={logoutStub}
        />
      }
      state={state}
      categories={BLOG_CATEGORIES}
    />
  );
}

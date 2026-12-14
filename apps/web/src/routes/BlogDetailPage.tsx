"use client";

import * as React from "react";
import { LandingHeader } from "@/features/landing";
import {
  BLOG_POSTS,
  BlogDetailView,
  type BlogPostMeta,
  type BlogStory,
  useBlogDetailPage,
} from "@/features/blog";
import { useSession } from "@/app/session";

export interface BlogDetailPageProps {
  post: BlogPostMeta;
  story: BlogStory;
}

export function BlogDetailPage({ post, story }: BlogDetailPageProps) {
  const { headerSurface } = useBlogDetailPage();
  const { status, user, logoutStub } = useSession();

  const relatedPosts = React.useMemo(
    () => BLOG_POSTS.filter((item) => item.slug !== post.slug),
    [post.slug]
  );

  return (
    <BlogDetailView
      header={
        <LandingHeader
          headerSurface={headerSurface}
          positionMode="fixed"
          activePath="/blog"
          isAuthenticated={status === "authenticated"}
          user={user}
          onLogout={logoutStub}
        />
      }
      post={post}
      story={story}
      relatedPosts={relatedPosts}
    />
  );
}

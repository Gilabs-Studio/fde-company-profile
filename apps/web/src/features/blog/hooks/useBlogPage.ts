"use client";

import * as React from "react";
import type { BlogCategory, BlogIndexState } from "../types/blog.types";
import { BLOG_POSTS } from "../utils/blog.data";

export type BlogHeaderSurface = "hero" | "dark" | "light";

export interface BlogDetailState {
  headerSurface: BlogHeaderSurface;
}

function useThemeHeaderSurface(): BlogHeaderSurface {
  const [headerSurface, setHeaderSurface] =
    React.useState<BlogHeaderSurface>("dark");

  React.useEffect(() => {
    if (typeof document === "undefined") return;

    const syncTheme = () => {
      const theme = document.documentElement.dataset.theme;
      setHeaderSurface(theme === "light" ? "light" : "dark");
    };

    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  }, []);

  return headerSurface;
}

export function useBlogIndexPage(): BlogIndexState {
  const headerSurface = useThemeHeaderSurface();
  const [selectedCategory, setSelectedCategory] =
    React.useState<BlogCategory>("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  const filteredPosts = React.useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return BLOG_POSTS.filter((post) => {
      if (selectedCategory !== "all" && post.category !== selectedCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        post.title.toLowerCase().includes(normalizedQuery) ||
        post.summary.toLowerCase().includes(normalizedQuery) ||
        post.categoryLabel.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [selectedCategory, searchQuery]);

  return {
    headerSurface,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    filteredPosts,
  };
}

export function useBlogDetailPage(): BlogDetailState {
  const headerSurface = useThemeHeaderSurface();
  return { headerSurface };
}

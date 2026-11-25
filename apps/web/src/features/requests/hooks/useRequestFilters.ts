"use client";

import * as React from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import type {
  RequestFilterParams,
  RequestStatus,
  RequestKind,
  RequestPriority,
} from "../types/request.types";

export function useRequestFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters: RequestFilterParams = React.useMemo(() => {
    const statusParam = searchParams?.get("status") as RequestStatus | "all" | null;
    const kindParam = searchParams?.get("kind") as RequestKind | "all" | null;
    const priorityParam = searchParams?.get("priority") as RequestPriority | "all" | null;
    const qParam = searchParams?.get("q");
    const pageParam = searchParams?.get("page");
    const sortParam = searchParams?.get("sort");
    const viewParam = searchParams?.get("view") as "table" | "board" | null;

    return {
      status: statusParam || "all",
      kind: kindParam || "all",
      priority: priorityParam || "all",
      q: qParam || "",
      sort: sortParam || "created_desc",
      page: pageParam ? Math.max(1, parseInt(pageParam, 10)) : 1,
      per_page: 20,
      view: viewParam || "table",
    };
  }, [searchParams]);

  const updateFilters = React.useCallback(
    (newFilters: Partial<RequestFilterParams>) => {
      const next = new URLSearchParams(searchParams?.toString() || "");

      for (const [key, value] of Object.entries(newFilters)) {
        if (value === undefined || value === "" || value === "all") {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }

      if (
        newFilters.status !== undefined ||
        newFilters.kind !== undefined ||
        newFilters.priority !== undefined ||
        newFilters.q !== undefined ||
        newFilters.sort !== undefined
      ) {
        if (newFilters.page === undefined) {
          next.set("page", "1");
        }
      }

      const queryString = next.toString();
      router.push(queryString ? `${pathname}?${queryString}` : pathname);
    },
    [searchParams, router, pathname]
  );

  const setFilter = React.useCallback(
    (key: keyof RequestFilterParams, value: unknown) => {
      updateFilters({ [key]: value });
    },
    [updateFilters]
  );

  const setPage = React.useCallback(
    (page: number) => {
      updateFilters({ page });
    },
    [updateFilters]
  );

  const resetFilters = React.useCallback(() => {
    router.push(pathname);
  }, [router, pathname]);

  return {
    filters,
    updateFilters,
    setFilter,
    setPage,
    resetFilters,
  };
}

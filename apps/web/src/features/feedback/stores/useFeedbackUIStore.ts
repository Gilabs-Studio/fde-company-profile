import { create } from "zustand";
import type { FeedbackCategory, FeedbackStatus } from "../types/feedback.types";

interface FeedbackUIState {
  statusFilter: FeedbackStatus | "all";
  categoryFilter: FeedbackCategory | "all";
  searchQuery: string;
  page: number;
  setStatusFilter: (status: FeedbackStatus | "all") => void;
  setCategoryFilter: (category: FeedbackCategory | "all") => void;
  setSearchQuery: (q: string) => void;
  setPage: (page: number) => void;
  resetFilters: () => void;
}

export const useFeedbackUIStore = create<FeedbackUIState>((set) => ({
  statusFilter: "all",
  categoryFilter: "all",
  searchQuery: "",
  page: 1,
  setStatusFilter: (statusFilter) => set({ statusFilter, page: 1 }),
  setCategoryFilter: (categoryFilter) => set({ categoryFilter, page: 1 }),
  setSearchQuery: (searchQuery) => set({ searchQuery, page: 1 }),
  setPage: (page) => set({ page }),
  resetFilters: () =>
    set({
      statusFilter: "all",
      categoryFilter: "all",
      searchQuery: "",
      page: 1,
    }),
}));

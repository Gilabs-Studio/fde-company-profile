import { create } from "zustand";
import type {
  ActivityCategoryFilter,
  ActivityPeriodMode,
} from "../types/staffActivity.types";

interface StaffActivityUIState {
  period: ActivityPeriodMode;
  fromDate: string;
  toDate: string;
  actorId: string;
  category: ActivityCategoryFilter;
  searchQuery: string;
  page: number;
  setPeriod: (period: ActivityPeriodMode) => void;
  setFromDate: (fromDate: string) => void;
  setToDate: (toDate: string) => void;
  setActorId: (actorId: string) => void;
  setCategory: (category: ActivityCategoryFilter) => void;
  setSearchQuery: (searchQuery: string) => void;
  setPage: (page: number) => void;
  resetFilters: () => void;
}

export const useStaffActivityUIStore = create<StaffActivityUIState>((set) => ({
  period: "this_month",
  fromDate: "",
  toDate: "",
  actorId: "all",
  category: "all",
  searchQuery: "",
  page: 1,
  setPeriod: (period) => set({ period, page: 1 }),
  setFromDate: (fromDate) => set({ fromDate, page: 1 }),
  setToDate: (toDate) => set({ toDate, page: 1 }),
  setActorId: (actorId) => set({ actorId, page: 1 }),
  setCategory: (category) => set({ category, page: 1 }),
  setSearchQuery: (searchQuery) => set({ searchQuery, page: 1 }),
  setPage: (page) => set({ page }),
  resetFilters: () =>
    set({
      period: "this_month",
      fromDate: "",
      toDate: "",
      actorId: "all",
      category: "all",
      searchQuery: "",
      page: 1,
    }),
}));

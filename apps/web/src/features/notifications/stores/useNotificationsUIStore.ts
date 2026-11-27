import { create } from "zustand";
import type { NotificationCategory } from "../types/notification.types";

export interface NotificationsUIState {
  statusFilter: "unread" | "all";
  categoryFilter: NotificationCategory | "all";
  orgFilter: string;
  searchQuery: string;
  page: number;
  setStatusFilter: (status: "unread" | "all") => void;
  setCategoryFilter: (category: NotificationCategory | "all") => void;
  setOrgFilter: (orgId: string) => void;
  setSearchQuery: (q: string) => void;
  setPage: (page: number) => void;
  resetFilters: () => void;
}

export const useNotificationsUIStore = create<NotificationsUIState>((set) => ({
  statusFilter: "unread",
  categoryFilter: "all",
  orgFilter: "all",
  searchQuery: "",
  page: 1,
  setStatusFilter: (statusFilter) => set({ statusFilter, page: 1 }),
  setCategoryFilter: (categoryFilter) => set({ categoryFilter, page: 1 }),
  setOrgFilter: (orgFilter) => set({ orgFilter, page: 1 }),
  setSearchQuery: (searchQuery) => set({ searchQuery, page: 1 }),
  setPage: (page) => set({ page }),
  resetFilters: () =>
    set({
      statusFilter: "unread",
      categoryFilter: "all",
      orgFilter: "all",
      searchQuery: "",
      page: 1,
    }),
}));

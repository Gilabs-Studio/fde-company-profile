import { create } from "zustand";
import type { StaffAccountStatus, StaffRole } from "../types/staffTeam.types";

interface StaffTeamUIState {
  roleFilter: StaffRole | "all";
  statusFilter: StaffAccountStatus | "all";
  searchQuery: string;
  page: number;
  setRoleFilter: (role: StaffRole | "all") => void;
  setStatusFilter: (status: StaffAccountStatus | "all") => void;
  setSearchQuery: (q: string) => void;
  setPage: (page: number) => void;
  resetFilters: () => void;
}

export const useStaffTeamUIStore = create<StaffTeamUIState>((set) => ({
  roleFilter: "all",
  statusFilter: "all",
  searchQuery: "",
  page: 1,
  setRoleFilter: (roleFilter) => set({ roleFilter, page: 1 }),
  setStatusFilter: (statusFilter) => set({ statusFilter, page: 1 }),
  setSearchQuery: (searchQuery) => set({ searchQuery, page: 1 }),
  setPage: (page) => set({ page }),
  resetFilters: () =>
    set({
      roleFilter: "all",
      statusFilter: "all",
      searchQuery: "",
      page: 1,
    }),
}));

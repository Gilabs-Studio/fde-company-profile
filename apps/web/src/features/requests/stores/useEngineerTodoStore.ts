import { create } from "zustand";

const STORAGE_KEY = "gilabs_engineer_focused_features_v1";
const STARRED_PROJECTS_STORAGE_KEY = "gilabs_staff_starred_projects_v1";
const SIDEBAR_FILTER_STORAGE_KEY = "gilabs_staff_sidebar_filter_v1";

export type EngineerTodoTab = "all" | "focused" | "urgent";
export type SidebarProjectFilter = "starred" | "all" | "client";

interface EngineerTodoState {
  focusedFeatureIds: string[];
  starredProjectIds: string[];
  sidebarProjectFilter: SidebarProjectFilter;
  activeTab: EngineerTodoTab;
  searchQuery: string;
  hasHydrated: boolean;
  hydrate: () => void;
  toggleFocusFeature: (featureKey: string) => void;
  toggleStarProject: (projectId: string) => void;
  setSidebarProjectFilter: (mode: SidebarProjectFilter) => void;
  setActiveTab: (tab: EngineerTodoTab) => void;
  setSearchQuery: (q: string) => void;
}

function readStoredStringArray(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function writeStoredStringArray(key: string, ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

function readStoredSidebarFilter(starredCount: number): SidebarProjectFilter {
  if (typeof window === "undefined") return "all";
  try {
    const raw = window.localStorage.getItem(SIDEBAR_FILTER_STORAGE_KEY);
    if (raw === "starred" || raw === "all" || raw === "client") {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return starredCount > 0 ? "starred" : "all";
}

function writeStoredSidebarFilter(mode: SidebarProjectFilter) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SIDEBAR_FILTER_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota errors
  }
}

export const useEngineerTodoStore = create<EngineerTodoState>((set, get) => ({
  focusedFeatureIds: [],
  starredProjectIds: [],
  sidebarProjectFilter: "all",
  activeTab: "all",
  searchQuery: "",
  hasHydrated: false,

  hydrate: () => {
    if (get().hasHydrated) return;
    const starred = readStoredStringArray(STARRED_PROJECTS_STORAGE_KEY);
    set({
      focusedFeatureIds: readStoredStringArray(STORAGE_KEY),
      starredProjectIds: starred,
      sidebarProjectFilter: readStoredSidebarFilter(starred.length),
      hasHydrated: true,
    });
  },

  toggleFocusFeature: (featureKey) => {
    const current = get().focusedFeatureIds;
    const next = current.includes(featureKey)
      ? current.filter((id) => id !== featureKey)
      : [featureKey, ...current];
    writeStoredStringArray(STORAGE_KEY, next);
    set({ focusedFeatureIds: next });
  },

  toggleStarProject: (projectId) => {
    const current = get().starredProjectIds;
    const next = current.includes(projectId)
      ? current.filter((id) => id !== projectId)
      : [projectId, ...current];
    writeStoredStringArray(STARRED_PROJECTS_STORAGE_KEY, next);
    set({ starredProjectIds: next });
  },

  setSidebarProjectFilter: (mode) => {
    writeStoredSidebarFilter(mode);
    set({ sidebarProjectFilter: mode });
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  setSearchQuery: (q) => set({ searchQuery: q }),
}));

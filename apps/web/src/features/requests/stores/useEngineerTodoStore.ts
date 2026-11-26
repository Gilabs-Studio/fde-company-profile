import { create } from "zustand";

const STORAGE_KEY = "gilabs_engineer_focused_features_v1";

export type EngineerTodoTab = "all" | "focused" | "urgent";

interface EngineerTodoState {
  focusedFeatureIds: string[];
  activeTab: EngineerTodoTab;
  searchQuery: string;
  hasHydrated: boolean;
  hydrate: () => void;
  toggleFocusFeature: (featureKey: string) => void;
  setActiveTab: (tab: EngineerTodoTab) => void;
  setSearchQuery: (q: string) => void;
}

function readStoredFocusIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function writeStoredFocusIds(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export const useEngineerTodoStore = create<EngineerTodoState>((set, get) => ({
  focusedFeatureIds: [],
  activeTab: "all",
  searchQuery: "",
  hasHydrated: false,

  hydrate: () => {
    if (get().hasHydrated) return;
    set({
      focusedFeatureIds: readStoredFocusIds(),
      hasHydrated: true,
    });
  },

  toggleFocusFeature: (featureKey) => {
    const current = get().focusedFeatureIds;
    const next = current.includes(featureKey)
      ? current.filter((id) => id !== featureKey)
      : [featureKey, ...current];
    writeStoredFocusIds(next);
    set({ focusedFeatureIds: next });
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  setSearchQuery: (q) => set({ searchQuery: q }),
}));

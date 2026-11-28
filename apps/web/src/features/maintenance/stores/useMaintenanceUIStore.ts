import { create } from 'zustand';

export type StaffMaintenanceTab = 'apps' | 'deploys' | 'servers';

interface MaintenanceUIState {
  activeStaffTab: StaffMaintenanceTab;
  appSearch: string;
  healthFilter: string;
  serverSearch: string;
  setActiveStaffTab: (tab: StaffMaintenanceTab) => void;
  setAppSearch: (q: string) => void;
  setHealthFilter: (health: string) => void;
  setServerSearch: (q: string) => void;
}

export const useMaintenanceUIStore = create<MaintenanceUIState>((set) => ({
  activeStaffTab: 'apps',
  appSearch: '',
  healthFilter: 'all',
  serverSearch: '',
  setActiveStaffTab: (activeStaffTab) => set({ activeStaffTab }),
  setAppSearch: (appSearch) => set({ appSearch }),
  setHealthFilter: (healthFilter) => set({ healthFilter }),
  setServerSearch: (serverSearch) => set({ serverSearch }),
}));

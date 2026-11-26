import { create } from 'zustand';

export type WorkspaceMobilePane = 'threads' | 'chat' | 'roadmap';

interface WorkspaceUIState {
  activeChannel: string;
  mobilePane: WorkspaceMobilePane;
  selectedStaffOrgId: string;
  setActiveChannel: (channel: string) => void;
  setMobilePane: (pane: WorkspaceMobilePane) => void;
  setSelectedStaffOrgId: (orgId: string) => void;
}

export const useWorkspaceUIStore = create<WorkspaceUIState>((set) => ({
  activeChannel: 'general',
  mobilePane: 'chat',
  selectedStaffOrgId: '',
  setActiveChannel: (activeChannel) =>
    set((state) => (state.activeChannel === activeChannel ? state : { activeChannel })),
  setMobilePane: (mobilePane) =>
    set((state) => (state.mobilePane === mobilePane ? state : { mobilePane })),
  setSelectedStaffOrgId: (selectedStaffOrgId) =>
    set((state) => (state.selectedStaffOrgId === selectedStaffOrgId ? state : { selectedStaffOrgId })),
}));

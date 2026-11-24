import { create } from 'zustand';

interface ExampleUIState {
  isCreateDialogOpen: boolean;
  searchFilter: string;
  setCreateDialogOpen: (isOpen: boolean) => void;
  setSearchFilter: (query: string) => void;
}

export const useExampleStore = create<ExampleUIState>((set) => ({
  isCreateDialogOpen: false,
  searchFilter: '',
  setCreateDialogOpen: (isOpen) => set({ isCreateDialogOpen: isOpen }),
  setSearchFilter: (query) => set({ searchFilter: query }),
}));

import { create } from 'zustand';
import type { ClientActivityFilter } from '../types/clients.types';

interface ClientsUIState {
  activityFilter: ClientActivityFilter;
  searchQuery: string;
  page: number;
  setActivityFilter: (filter: ClientActivityFilter) => void;
  setSearchQuery: (q: string) => void;
  setPage: (page: number) => void;
}

export const useClientsUIStore = create<ClientsUIState>((set) => ({
  activityFilter: 'all',
  searchQuery: '',
  page: 1,
  setActivityFilter: (activityFilter) => set({ activityFilter, page: 1 }),
  setSearchQuery: (searchQuery) => set({ searchQuery, page: 1 }),
  setPage: (page) => set({ page }),
}));

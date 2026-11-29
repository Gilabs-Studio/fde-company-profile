import { create } from 'zustand';
import type {
  AssetCategory,
  AssetStatus,
  ClientFolderActivityFilter,
  ClientFolderSort,
} from '../types/assets.types';

export type AssetsViewMode = 'list' | 'grid';

interface AssetsUIState {
  viewMode: AssetsViewMode;
  selectedOrgId: string;
  selectedRequestRef: string;
  categoryFilter: AssetCategory | 'all';
  statusFilter: AssetStatus | 'all';
  searchQuery: string;
  page: number;
  clientActivityFilter: ClientFolderActivityFilter;
  clientSort: ClientFolderSort;
  clientSearchQuery: string;
  clientPage: number;
  setViewMode: (mode: AssetsViewMode) => void;
  setSelectedOrgId: (orgId: string) => void;
  setSelectedRequestRef: (ref: string) => void;
  setCategoryFilter: (cat: AssetCategory | 'all') => void;
  setStatusFilter: (status: AssetStatus | 'all') => void;
  setSearchQuery: (q: string) => void;
  setPage: (page: number) => void;
  setClientActivityFilter: (filter: ClientFolderActivityFilter) => void;
  setClientSort: (sort: ClientFolderSort) => void;
  setClientSearchQuery: (q: string) => void;
  setClientPage: (page: number) => void;
  applyDeepLink: (orgId: string, requestRef: string) => void;
  resetFilters: () => void;
}

export const useAssetsUIStore = create<AssetsUIState>((set) => ({
  viewMode: 'list',
  selectedOrgId: '',
  selectedRequestRef: '',
  categoryFilter: 'all',
  statusFilter: 'all',
  searchQuery: '',
  page: 1,
  clientActivityFilter: 'all',
  clientSort: 'recent',
  clientSearchQuery: '',
  clientPage: 1,
  setViewMode: (viewMode) => set({ viewMode }),
  setSelectedOrgId: (selectedOrgId) =>
    set({
      selectedOrgId,
      selectedRequestRef: '',
      categoryFilter: 'all',
      statusFilter: 'all',
      searchQuery: '',
      page: 1,
    }),
  setSelectedRequestRef: (selectedRequestRef) => set({ selectedRequestRef, page: 1 }),
  setCategoryFilter: (categoryFilter) => set({ categoryFilter, page: 1 }),
  setStatusFilter: (statusFilter) => set({ statusFilter, page: 1 }),
  setSearchQuery: (searchQuery) => set({ searchQuery, page: 1 }),
  setPage: (page) => set({ page }),
  setClientActivityFilter: (clientActivityFilter) => set({ clientActivityFilter, clientPage: 1 }),
  setClientSort: (clientSort) => set({ clientSort, clientPage: 1 }),
  setClientSearchQuery: (clientSearchQuery) => set({ clientSearchQuery, clientPage: 1 }),
  setClientPage: (clientPage) => set({ clientPage }),
  applyDeepLink: (orgId, requestRef) =>
    set({
      selectedOrgId: orgId,
      selectedRequestRef: requestRef,
      categoryFilter: 'all',
      statusFilter: 'all',
      searchQuery: '',
      page: 1,
    }),
  resetFilters: () =>
    set({
      selectedOrgId: '',
      selectedRequestRef: '',
      categoryFilter: 'all',
      statusFilter: 'all',
      searchQuery: '',
      page: 1,
    }),
}));

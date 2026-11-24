import { create } from 'zustand';
import type { RequestItem } from '../types/request.types';

interface RequestUIState {
  isCreateModalOpen: boolean;
  isEditModalOpen: boolean;
  isDetailModalOpen: boolean;
  isRevisionModalOpen: boolean;
  selectedRequestId: string | null;
  editingRequest: RequestItem | null;
  viewMode: 'list' | 'board';

  openCreateModal: () => void;
  closeCreateModal: () => void;
  openEditModal: (req: RequestItem) => void;
  closeEditModal: () => void;
  openDetailModal: (id: string) => void;
  closeDetailModal: () => void;
  openRevisionModal: (id: string) => void;
  closeRevisionModal: () => void;
  setViewMode: (mode: 'list' | 'board') => void;
  setSelectedRequestId: (id: string | null) => void;
  setIsCreateModalOpen: (open: boolean) => void;
  setIsEditModalOpen: (open: boolean) => void;
}

export const useRequestUIStore = create<RequestUIState>((set) => ({
  isCreateModalOpen: false,
  isEditModalOpen: false,
  isDetailModalOpen: false,
  isRevisionModalOpen: false,
  selectedRequestId: null,
  editingRequest: null,
  viewMode: 'list',

  openCreateModal: () => set({ isCreateModalOpen: true }),
  closeCreateModal: () => set({ isCreateModalOpen: false }),

  openEditModal: (req) => set({ isEditModalOpen: true, editingRequest: req }),
  closeEditModal: () => set({ isEditModalOpen: false, editingRequest: null }),

  openDetailModal: (id) => set({ isDetailModalOpen: true, selectedRequestId: id }),
  closeDetailModal: () => set({ isDetailModalOpen: false, selectedRequestId: null }),

  openRevisionModal: (id) => set({ isRevisionModalOpen: true, selectedRequestId: id }),
  closeRevisionModal: () => set({ isRevisionModalOpen: false }),

  setViewMode: (mode) => set({ viewMode: mode }),
  setSelectedRequestId: (id) => set({ selectedRequestId: id }),
  setIsCreateModalOpen: (open) => set({ isCreateModalOpen: open }),
  setIsEditModalOpen: (open) => set({ isEditModalOpen: open }),
}));

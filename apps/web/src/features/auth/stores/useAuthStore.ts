import { create } from "zustand";
import type { User, Organization } from "../types/auth.types";

export interface AuthState {
  user: User | null;
  organization: Organization | null;
  role: string | null;
  permissions: string[];
  isAuthenticated: boolean;
  setAuth: (user: User, org: Organization | null, role: string, permissions: string[]) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  organization: null,
  role: null,
  permissions: [],
  isAuthenticated: false,
  setAuth: (user, organization, role, permissions) =>
    set({
      user,
      organization,
      role,
      permissions,
      isAuthenticated: true,
    }),
  clearAuth: () =>
    set({
      user: null,
      organization: null,
      role: null,
      permissions: [],
      isAuthenticated: false,
    }),
}));

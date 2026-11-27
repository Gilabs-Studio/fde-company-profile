export type StaffRole = 'staff_admin' | 'staff_engineer';
export type ClientRole = 'client_owner' | 'client_member';
export type UserRole = StaffRole | ClientRole;

export interface User {
  id: string;
  email: string;
  name: string;
  whatsapp?: string;
  staff_role?: StaffRole | null;
  avatar_url?: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'suspended';
  active_slot_limit: number;
}

export type SessionStatus = 'authenticated' | 'unauthenticated' | 'loading';

export interface Session {
  status: SessionStatus;
  user: User | null;
  organization: Organization | null;
  permissions: string[];
}

export interface SessionContextValue extends Session {
  /**
   * Stub helper untuk mengubah sesi dalam pengujian / dev mode.
   * Akan digantikan oleh implementasi nyata pada prompt P3.
   */
  loginStub: (user: User, org: Organization, perms?: string[]) => void;
  logoutStub: () => Promise<void>;
  setRoleStub: (role: UserRole) => void;
  switchOrgStub: (org: Organization) => void;
}

import * as React from 'react';
import type {
  Session,
  SessionContextValue,
  User,
  Organization,
  UserRole,
} from './types';

const defaultMockUser: User = {
  id: 'usr_01j7x000000000000000000001',
  email: 'client@example.com',
  name: 'Kevin Sanjaya',
  staff_role: null,
};

const defaultMockOrg: Organization = {
  id: 'org_01j7x000000000000000000001',
  name: 'PT Teknologi Hebat',
  slug: 'pt-teknologi-hebat',
  status: 'active',
  active_slot_limit: 2,
};

const defaultClientOwnerPermissions = [
  'backlog:read',
  'backlog:write',
  'delivery:read',
  'billing:read',
  'billing:write',
  'team:read',
  'team:manage',
  'org:manage',
];

const SessionContext = React.createContext<SessionContextValue | null>(null);

export function useSession(): SessionContextValue {
  const context = React.useContext(SessionContext);
  if (!context) {
    throw new Error('useSession harus digunakan di dalam <SessionProvider>');
  }
  return context;
}

export interface SessionProviderProps {
  children: React.ReactNode;
  initialSession?: Partial<Session>;
}

export const SessionProvider: React.FC<SessionProviderProps> = ({
  children,
  initialSession,
}) => {
  const [session, setSession] = React.useState<Session>(() => ({
    status: initialSession?.status ?? 'authenticated',
    user: initialSession?.user ?? defaultMockUser,
    organization: initialSession?.organization ?? defaultMockOrg,
    permissions: initialSession?.permissions ?? defaultClientOwnerPermissions,
  }));

  const loginStub = React.useCallback(
    (user: User, org: Organization, perms: string[] = defaultClientOwnerPermissions) => {
      setSession({
        status: 'authenticated',
        user,
        organization: org,
        permissions: perms,
      });
    },
    []
  );

  const logoutStub = React.useCallback(() => {
    setSession({
      status: 'unauthenticated',
      user: null,
      organization: null,
      permissions: [],
    });
  }, []);

  const setRoleStub = React.useCallback((role: UserRole) => {
    setSession((prev) => {
      if (!prev.user) return prev;
      let newPerms: string[] = [];
      let staffRole: User['staff_role'] = null;

      switch (role) {
        case 'staff_admin':
          staffRole = 'staff_admin';
          newPerms = ['*'];
          break;
        case 'staff_engineer':
          staffRole = 'staff_engineer';
          newPerms = ['staff:read', 'staff:write', 'backlog:read', 'delivery:read'];
          break;
        case 'client_owner':
          staffRole = null;
          newPerms = defaultClientOwnerPermissions;
          break;
        case 'client_member':
          staffRole = null;
          newPerms = ['backlog:read', 'backlog:write', 'delivery:read', 'billing:read'];
          break;
      }

      return {
        ...prev,
        user: { ...prev.user, staff_role: staffRole },
        permissions: newPerms,
      };
    });
  }, []);

  const switchOrgStub = React.useCallback((org: Organization) => {
    setSession((prev) => ({
      ...prev,
      organization: org,
    }));
  }, []);

  const contextValue: SessionContextValue = React.useMemo(
    () => ({
      ...session,
      loginStub,
      logoutStub,
      setRoleStub,
      switchOrgStub,
    }),
    [session, loginStub, logoutStub, setRoleStub, switchOrgStub]
  );

  return (
    <SessionContext.Provider value={contextValue}>
      {children}
    </SessionContext.Provider>
  );
};

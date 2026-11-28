"use client";
import * as React from 'react';
import type {
  Session,
  SessionContextValue,
  User,
  Organization,
  UserRole,
} from './types';
import { setUnauthorizedHandler } from '@/shared/lib/apiClient';
import { queryClient } from '@/shared/lib/queryClient';

export interface SessionProviderProps {
  children: React.ReactNode;
  initialSession?: Partial<Session>;
  skipBootstrap?: boolean;
}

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
  'backlog:create',
  'backlog:review',
  'delivery:read',
  'billing:read',
  'billing:manage',
  'maintenance:read',
  'maintenance:request',
  'team:read',
  'team:invite',
  'team:manage',
  'org:read',
  'org:update',
];

/**
 * Memeriksa apakah path merupakan jalur internal yang aman untuk redirect.
 * Mencegah kerentanan Open Redirect dengan menolak external URL, scheme, //, atau protocol-relative.
 */
export function isInternalPath(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();

  // Harus diawali dengan '/' tunggal, tidak boleh '//' atau '/\'
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return false;
  }

  // Tidak boleh memuat skema seperti http:, https:, javascript:, data:
  if (/[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return false;
  }

  // Tidak boleh memuat kontrol karakter / spasi tidak valid
  if (/[\x00-\x1F\x7F]/.test(trimmed)) {
    return false;
  }

  return true;
}

/**
 * Sanitasi return_url; jika tidak valid sebagai jalur internal, kembali ke fallback '/'.
 */
export function sanitizeReturnUrl(url: string | null | undefined, fallback = '/'): string {
  if (isInternalPath(url)) {
    return url!.trim();
  }
  return fallback;
}

const SessionContext = React.createContext<SessionContextValue | null>(null);

export function useSession(): SessionContextValue {
  const context = React.useContext(SessionContext);
  if (!context) {
    throw new Error('useSession harus digunakan di dalam <SessionProvider>');
  }
  return context;
}

export const SessionProvider: React.FC<SessionProviderProps> = ({
  children,
  initialSession,
  skipBootstrap = false,
}) => {
  // Jika initialSession disediakan (misal di test), gunakan nilainya.
  // Jika tidak, mulai dengan 'loading' agar bootstrap memeriksa GET /auth/me.
  const [session, setSession] = React.useState<Session>(() => {
    if (initialSession) {
      return {
        status: initialSession.status ?? 'authenticated',
        user: initialSession.user !== undefined ? initialSession.user : defaultMockUser,
        organization:
          initialSession.organization !== undefined ? initialSession.organization : defaultMockOrg,
        permissions: initialSession.permissions ?? defaultClientOwnerPermissions,
      };
    }
    // Default runtime: mulai dalam keadaan loading untuk bootstrap
    return {
      status: 'loading',
      user: null,
      organization: null,
      permissions: [],
    };
  });

  // Penanganan 401 terpusat via apiClient handler
  React.useEffect(() => {
    const handleUnauthorized = () => {
      queryClient.clear();
      setSession({
        status: 'unauthenticated',
        user: null,
        organization: null,
        permissions: [],
      });

      if (typeof window !== 'undefined') {
        const pathname = window.location.pathname;
        const isPublicPath =
          pathname === '/' ||
          pathname.startsWith('/checkout') ||
          pathname.startsWith('/login') ||
          pathname.startsWith('/signup') ||
          pathname.startsWith('/forgot-password') ||
          pathname.startsWith('/auth/');
        if (!isPublicPath) {
          const current = pathname + window.location.search;
          const returnUrl = encodeURIComponent(sanitizeReturnUrl(current));
          window.location.href = `/login?return_url=${returnUrl}`;
        }
      }
    };

    setUnauthorizedHandler(handleUnauthorized);
  }, []);

  // Bootstrap sesi via GET /api/v1/auth/me saat mount
  React.useEffect(() => {
    // Lewati jika skipBootstrap atau jika initialSession eksplisit diberikan
    if (skipBootstrap || initialSession) {
      return;
    }

    let isMounted = true;

    async function bootstrap() {
      try {
        const res = await fetch('/api/v1/auth/me', {
          method: 'GET',
          headers: {
            'X-Requested-With': 'app',
            'Content-Type': 'application/json',
          },
          credentials: 'same-origin',
          cache: 'no-store',
        });

        if (!isMounted) return;

        if (res.ok) {
          const body = await res.json();
          if (body.success && body.data?.user) {
            setSession({
              status: 'authenticated',
              user: body.data.user,
              organization: body.data.org ?? null,
              permissions: body.data.permissions ?? [],
            });
            return;
          }
        }
      } catch {
        // Abaikan fetch error (koneksi belum siap / offline)
      }

      if (isMounted) {
        setSession({
          status: 'unauthenticated',
          user: null,
          organization: null,
          permissions: [],
        });
      }
    }

    bootstrap();

    return () => {
      isMounted = false;
    };
  }, [skipBootstrap, initialSession]);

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

  const logoutStub = React.useCallback(async () => {
    try {
      await fetch('/api/v1/auth/logout', {
        method: 'POST',
        headers: {
          'X-Requested-With': 'app',
          'Content-Type': 'application/json',
        },
        credentials: 'same-origin',
        cache: 'no-store',
      });
    } catch {
      // Abaikan network error saat logout agar state lokal tetap dibersihkan
    } finally {
      queryClient.clear();
      setSession({
        status: 'unauthenticated',
        user: null,
        organization: null,
        permissions: [],
      });
    }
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
          newPerms = ['staff:access', 'staff:audit:read', 'org:read', 'team:read', 'backlog:create', 'maintenance:read', 'maintenance:manage'];
          break;
        case 'client_owner':
          staffRole = null;
          newPerms = defaultClientOwnerPermissions;
          break;
        case 'client_member':
          staffRole = null;
          newPerms = ['org:read', 'team:read', 'backlog:create', 'backlog:review', 'maintenance:read', 'maintenance:request'];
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

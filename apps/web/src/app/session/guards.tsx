import * as React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSession, sanitizeReturnUrl } from './SessionContext';
import { Skeleton } from '@/shared/ui/skeleton';
import type { UserRole } from './types';

export interface RequireAuthProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const RequireAuth: React.FC<RequireAuthProps> = ({
  children,
  fallback,
}) => {
  const { status } = useSession();
  const location = useLocation();

  if (status === 'loading') {
    return (
      fallback || (
        <div className="min-h-screen bg-surface p-8 space-y-4">
          <Skeleton className="h-8 w-1/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-64 w-full" />
        </div>
      )
    );
  }

  if (status === 'unauthenticated') {
    const rawTarget = location.pathname + location.search;
    const returnUrl = encodeURIComponent(sanitizeReturnUrl(rawTarget));
    return <Navigate to={`/login?return_url=${returnUrl}`} replace />;
  }

  return <>{children}</>;
};

export interface RequireRoleProps {
  children: React.ReactNode;
  roles: UserRole[];
  fallback?: React.ReactNode;
}

export const RequireRole: React.FC<RequireRoleProps> = ({
  children,
  roles,
  fallback,
}) => {
  const { user, permissions } = useSession();

  if (!user) {
    return null;
  }

  // Determine current effective role
  let currentRole: UserRole = 'client_member';
  if (user.staff_role) {
    currentRole = user.staff_role;
  } else {
    // For client users, check if owner from permission
    const isOwner =
      permissions.includes('*') ||
      permissions.includes('team:manage') ||
      permissions.includes('org:update');
    currentRole = isOwner ? 'client_owner' : 'client_member';
  }

  const hasRole = roles.includes(currentRole);

  if (!hasRole) {
    return (
      fallback || (
        <div className="flex flex-col items-center justify-center p-12 text-center">
          <h2 className="text-xl font-bold text-text mb-2">403 - Akses Ditolak</h2>
          <p className="text-sm text-text-muted max-w-md">
            Anda tidak memiliki hak akses yang diperlukan untuk melihat halaman ini.
          </p>
        </div>
      )
    );
  }

  return <>{children}</>;
};

export interface RequirePermissionProps {
  children: React.ReactNode;
  permission: string;
  fallback?: React.ReactNode;
}

export const RequirePermission: React.FC<RequirePermissionProps> = ({
  children,
  permission,
  fallback,
}) => {
  const { permissions } = useSession();

  const hasPermission =
    permissions.includes('*') || permissions.includes(permission);

  if (!hasPermission) {
    return (
      fallback || (
        <div className="flex flex-col items-center justify-center p-12 text-center">
          <h2 className="text-xl font-bold text-text mb-2">403 - Akses Ditolak</h2>
          <p className="text-sm text-text-muted max-w-md">
            Anda tidak memiliki izin ({permission}) untuk mengakses bagian ini.
          </p>
        </div>
      )
    );
  }

  return <>{children}</>;
};

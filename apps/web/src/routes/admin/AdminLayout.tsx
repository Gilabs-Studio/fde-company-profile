import * as React from 'react';
import { Outlet, NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Menu,
  LogOut,
  User,
  ShieldAlert,
  Building2,
  Inbox,
  ScrollText,
  Bell,
} from 'lucide-react';
import { useSession } from '@/app/session';
import { ThemeToggle } from '@/app/ThemeToggle';
import { Drawer } from '@/shared/ui/drawer';
import { IconButton } from '@/shared/ui/icon-button';
import { Avatar } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { Skeleton } from '@/shared/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuDivider,
} from '@/shared/ui/dropdown-menu';
import { cn } from '@/shared/lib/cn';

interface StaffNavItem {
  id: string;
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const staffNavItems: StaffNavItem[] = [
  {
    id: 'queue',
    title: 'Antrean Tindakan',
    href: '/admin',
    icon: Inbox,
  },
  {
    id: 'clients',
    title: 'Daftar Klien',
    href: '/admin/clients',
    icon: Building2,
  },
  {
    id: 'audit',
    title: 'Log Audit',
    href: '/admin/audit-logs',
    icon: ScrollText,
  },
];

export const AdminLayout: React.FC = () => {
  const session = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const { status, user } = session;

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-surface p-8 space-y-4">
        <Skeleton className="h-8 w-1/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (status === 'unauthenticated') {
    const rawTarget = location.pathname + location.search;
    const returnUrl = encodeURIComponent(rawTarget);
    navigate(`/login?return_url=${returnUrl}`, { replace: true });
    return null;
  }

  // Guard: Must be staff
  if (!user?.staff_role) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-surface text-center">
        <ShieldAlert className="w-12 h-12 text-danger mb-4" />
        <h1 className="text-xl font-bold text-text mb-2">403 - Akses Ditolak</h1>
        <p className="text-sm text-text-muted max-w-md mb-6">
          Halaman Konsol Staf hanya dapat diakses oleh akun internal staf GiLabs.
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity cursor-pointer"
        >
          Kembali ke Portal Klien
        </Link>
      </div>
    );
  }

  const handleLogout = () => {
    session.logoutStub();
    navigate('/login');
  };

  const staffRoleLabel =
    user.staff_role === 'staff_admin' ? 'Staf Admin' : 'Staf Engineer';

  const renderNavLinks = (onItemClick?: () => void) => (
    <nav className="space-y-1 px-3 py-2">
      {staffNavItems.map((item) => {
        const IconComponent = item.icon;
        // Exact match for /admin, startsWith for others
        const isActive =
          item.href === '/admin'
            ? location.pathname === '/admin'
            : location.pathname.startsWith(item.href);

        return (
          <NavLink
            key={item.id}
            to={item.href}
            onClick={onItemClick}
            className={cn(
              'flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer select-none',
              isActive
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-text-muted hover:text-text hover:bg-surface-raised'
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              <IconComponent className="w-5 h-5 shrink-0 text-current" />
              <span className="truncate">{item.title}</span>
            </div>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col bg-surface text-text">
      {/* Skip to Content for Accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-toast focus:p-3 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:shadow-lg focus:outline-none"
      >
        Lewati ke konten utama
      </a>

      {/* Staff Topbar */}
      <header className="sticky top-0 z-sticky flex items-center justify-between h-16 px-4 md:px-6 border-b border-border bg-surface-overlay/90 backdrop-blur-md">
        {/* Left: Hamburger & Staff Brand */}
        <div className="flex items-center gap-3">
          <div className="md:hidden">
            <IconButton
              aria-label="Buka navigasi menu staf"
              variant="ghost"
              size="sm"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </IconButton>
          </div>

          <Link to="/admin" className="flex items-center gap-2 cursor-pointer select-none">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground font-bold text-base">
              G
            </div>
            <span className="font-bold text-base md:text-lg tracking-tight text-text">
              Konsol Staf <span className="text-primary font-normal text-xs md:text-sm">GiLabs</span>
            </span>
          </Link>

          <Badge variant="primary" size="sm" className="hidden sm:inline-flex ml-2">
            {staffRoleLabel}
          </Badge>
        </div>

        {/* Right: Theme Toggle & Staff User Dropdown */}
        <div className="flex items-center gap-2 md:gap-3">
          <ThemeToggle />

          <DropdownMenu
            align="right"
            trigger={
              <button
                type="button"
                className="flex items-center gap-2 p-1.5 rounded-md hover:bg-surface-raised cursor-pointer select-none transition-colors"
                aria-label="Menu akun staf"
              >
                <Avatar
                  name={user.name || 'Staf'}
                  src={user.avatar_url}
                  size="sm"
                />
                <div className="hidden md:flex flex-col text-left">
                  <span className="text-xs font-semibold text-text leading-tight truncate max-w-36">
                    {user.name}
                  </span>
                  <span className="text-xs text-text-muted leading-tight">
                    {staffRoleLabel}
                  </span>
                </div>
              </button>
            }
          >
            <div className="px-3 py-2 border-b border-border-subtle">
              <p className="text-xs font-semibold text-text truncate">{user.name}</p>
              <p className="text-xs text-text-muted truncate">{user.email}</p>
            </div>
            <DropdownMenuItem
              icon={<User className="w-4 h-4" />}
              onClick={() => navigate('/account')}
            >
              Profil Saya
            </DropdownMenuItem>
            <DropdownMenuItem
              icon={<Bell className="w-4 h-4" />}
              onClick={() => navigate('/account/notifications')}
            >
              Preferensi Notifikasi
            </DropdownMenuItem>
            <DropdownMenuDivider />
            <DropdownMenuItem
              variant="danger"
              icon={<LogOut className="w-4 h-4" />}
              onClick={handleLogout}
            >
              Keluar
            </DropdownMenuItem>
          </DropdownMenu>
        </div>
      </header>

      {/* Main Container: Sidebar + Content */}
      <div className="flex-1 flex w-full">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex md:w-64 flex-col border-r border-border bg-surface shrink-0">
          <div className="flex-1 overflow-y-auto py-3">
            {renderNavLinks()}
          </div>

          <div className="p-4 border-t border-border-subtle bg-surface-raised/40 m-3 rounded-lg text-xs text-text-muted">
            <p className="font-semibold text-text mb-1">Akses Internal</p>
            <p>Konsol operasional teknis & administratif GiLabs.</p>
          </div>
        </aside>

        {/* Mobile Sidebar Drawer */}
        <Drawer
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
          position="left"
          size="sm"
          title={
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded bg-primary flex items-center justify-center text-primary-foreground font-bold text-xs">
                G
              </div>
              <span className="font-bold text-base text-text">Konsol Staf GiLabs</span>
            </div>
          }
        >
          <div className="p-3 mb-3 rounded-md bg-surface-raised border border-border-subtle">
            <p className="text-xs font-semibold text-text truncate">{user.name}</p>
            <p className="text-xs text-text-muted">{staffRoleLabel}</p>
          </div>
          {renderNavLinks(() => setIsMobileMenuOpen(false))}
        </Drawer>

        {/* Main Content Area */}
        <main id="main-content" className="flex-1 min-w-0 p-4 sm:p-6 md:p-8 bg-surface">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;

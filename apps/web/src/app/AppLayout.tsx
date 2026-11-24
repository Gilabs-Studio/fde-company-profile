import * as React from 'react';
import { Outlet, NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, LogOut, User, Shield, Building2, Bell } from 'lucide-react';
import { useSession } from './session';
import { getNavigationItems, type NavItem } from './nav';
import { ThemeToggle } from './ThemeToggle';
import { Drawer } from '@/shared/ui/drawer';
import { IconButton } from '@/shared/ui/icon-button';
import { Avatar } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuDivider,
} from '@/shared/ui/dropdown-menu';
import { cn } from '@/shared/lib/cn';

export const AppLayout: React.FC = () => {
  const session = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const navItems = React.useMemo(() => {
    return getNavigationItems(session);
  }, [session]);

  const handleLogout = () => {
    session.logoutStub();
    navigate('/login');
  };

  const org = session.organization;
  const user = session.user;

  const renderNavLinks = (onItemClick?: () => void) => (
    <nav className="space-y-1 px-3 py-2">
      {navItems.map((item: NavItem) => {
        const IconComponent = item.icon;
        const isActive = location.pathname === item.href;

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
            {item.badge && (
              <Badge
                variant={isActive ? 'secondary' : 'primary'}
                size="sm"
                className="ml-auto"
              >
                {item.badge}
              </Badge>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col bg-surface text-text">
      {/* Skip to Content for Keyboard Accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-toast focus:p-3 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:shadow-lg focus:outline-none"
      >
        Lewati ke konten utama
      </a>

      {/* Topbar */}
      <header className="sticky top-0 z-sticky flex items-center justify-between h-16 px-4 md:px-6 border-b border-border bg-surface-overlay/90 backdrop-blur-md">
        {/* Left: Mobile hamburger & Brand */}
        <div className="flex items-center gap-3">
          <div className="md:hidden">
            <IconButton
              aria-label="Buka navigasi menu"
              variant="ghost"
              size="sm"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </IconButton>
          </div>

          <Link to="/" className="flex items-center gap-2 cursor-pointer select-none">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground font-bold text-base">
              G
            </div>
            <span className="font-bold text-base md:text-lg tracking-tight text-text hidden sm:inline">
              GiLabs <span className="text-primary font-normal text-xs md:text-sm">Portal</span>
            </span>
          </Link>

          {/* Active Organization Chip */}
          {org && (
            <div className="hidden lg:flex items-center gap-2 ml-4 pl-4 border-l border-border-subtle">
              <Building2 className="w-4 h-4 text-text-muted" />
              <span className="text-xs font-semibold text-text truncate max-w-48">
                {org.name}
              </span>
              <Badge variant="secondary" size="sm">
                {org.active_slot_limit} Slot Task
              </Badge>
            </div>
          )}
        </div>

        {/* Right: Theme Toggle & Account Menu */}
        <div className="flex items-center gap-2 md:gap-3">
          <ThemeToggle />

          {/* Account Dropdown */}
          <DropdownMenu
            align="right"
            trigger={
              <button
                type="button"
                className="flex items-center gap-2 p-1.5 rounded-md hover:bg-surface-raised cursor-pointer select-none transition-colors"
                aria-label="Menu akun pengguna"
              >
                <Avatar
                  name={user?.name || 'Pengguna'}
                  src={user?.avatar_url}
                  size="sm"
                />
                <div className="hidden md:flex flex-col text-left">
                  <span className="text-xs font-semibold text-text leading-tight truncate max-w-36">
                    {user?.name}
                  </span>
                  <span className="text-xs text-text-muted leading-tight">
                    {user?.staff_role ? 'Staf GiLabs' : 'Klien'}
                  </span>
                </div>
              </button>
            }
          >
            <div className="px-3 py-2 border-b border-border-subtle">
              <p className="text-xs font-semibold text-text truncate">{user?.name}</p>
              <p className="text-xs text-text-muted truncate">{user?.email}</p>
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
            {user?.staff_role ? (
              <DropdownMenuItem
                icon={<Shield className="w-4 h-4" />}
                onClick={() => navigate('/admin')}
              >
                Konsol Staf
              </DropdownMenuItem>
            ) : (
              (session.permissions.includes('*') ||
                session.permissions.includes('team:manage')) && (
                <DropdownMenuItem
                  icon={<Shield className="w-4 h-4" />}
                  onClick={() => navigate('/team')}
                >
                  Kelola Tim
                </DropdownMenuItem>
              )
            )}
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
        {/* Desktop Sidebar (>=768px) */}
        <aside className="hidden md:flex md:w-64 flex-col border-r border-border bg-surface shrink-0">
          <div className="flex-1 overflow-y-auto py-3">
            {renderNavLinks()}
          </div>

          {/* Sidebar Footer Info */}
          {org && (
            <div className="p-4 border-t border-border-subtle bg-surface-raised/40 m-3 rounded-lg">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-medium text-text-muted">Kapasitas Task</span>
                <span className="font-semibold text-text">0 / {org.active_slot_limit} Aktif</span>
              </div>
              <div className="w-full bg-surface rounded-full h-1.5 overflow-hidden">
                <div className="bg-primary h-full rounded-full w-0" />
              </div>
            </div>
          )}
        </aside>

        {/* Mobile Sidebar (Drawer) */}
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
              <span className="font-bold text-base text-text">GiLabs Portal</span>
            </div>
          }
        >
          {org && (
            <div className="p-3 mb-3 rounded-md bg-surface-raised border border-border-subtle">
              <p className="text-xs font-semibold text-text truncate">{org.name}</p>
              <p className="text-xs text-text-muted">{org.active_slot_limit} Slot Task Tersedia</p>
            </div>
          )}
          {renderNavLinks(() => setIsMobileMenuOpen(false))}
        </Drawer>

        {/* Page Main Content Area */}
        <main id="main-content" className="flex-1 min-w-0 p-4 sm:p-6 md:p-8 bg-surface">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

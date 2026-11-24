import * as React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { ThemeToggle } from './ThemeToggle';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-surface text-text">
      {/* Top Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border-subtle">
        <Link to="/" className="flex items-center gap-2 cursor-pointer select-none">
          <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg">
            G
          </div>
          <span className="font-bold text-lg tracking-tight text-text">
            GiLabs <span className="text-primary font-normal text-sm">Portal</span>
          </span>
        </Link>
        <ThemeToggle />
      </header>

      {/* Main Form Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 md:p-8">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-text-muted border-t border-border-subtle">
        &copy; {new Date().getFullYear()} GiLabs. Hak cipta dilindungi undang-undang.
      </footer>
    </div>
  );
};

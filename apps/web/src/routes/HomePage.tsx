import * as React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui/button';

export const HomePage: React.FC = () => {
  const [theme, setTheme] = React.useState<'light' | 'dark'>('light');

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  return (
    <div className="min-h-screen bg-surface text-text flex flex-col">
      <header className="border-b border-border bg-surface-raised px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground font-bold">
            G
          </div>
          <h1 className="text-xl font-bold tracking-tight text-text">GiLabs Portal</h1>
        </div>
        <div className="flex items-center space-x-3">
          <Button variant="outline" size="sm" onClick={toggleTheme}>
            {theme === 'light' ? 'Mode Gelap' : 'Mode Terang'}
          </Button>
          <Link to="/example">
            <Button variant="primary" size="sm">
              Modul Contoh
            </Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-12 space-y-8">
        <section className="space-y-4">
          <span className="inline-block px-3 py-1 rounded-md text-xs font-semibold uppercase tracking-wider bg-secondary text-secondary-foreground border border-border-subtle">
            Fondasi v1.0
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-text tracking-tight">
            Portal Langganan Engineering GiLabs
          </h2>
          <p className="text-text-muted text-lg max-w-2xl">
            Selamat datang di GiLabs Portal. Platform multi-tenant untuk manajemen backlog,
            kapasitas pengerjaan rekayasa, delivery rilis mingguan, serta billing transparan.
          </p>
        </section>

        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-6 rounded-lg border border-border bg-surface-raised space-y-3">
            <h3 className="font-bold text-text text-lg">Multi-Tenant Terisolasi</h3>
            <p className="text-sm text-text-muted">
              Data klien terisolasi ketat di level database dan diverifikasi melalui uji otomatis
              antar tenant.
            </p>
          </div>

          <div className="p-6 rounded-lg border border-border bg-surface-raised space-y-3">
            <h3 className="font-bold text-text text-lg">Sistem Desain Semantik</h3>
            <p className="text-sm text-text-muted">
              Didukung Tailwind CSS v4 dengan token semantik murni, adaptasi dark mode otomatis,
              serta pemenuhan aksesibilitas WCAG AA.
            </p>
          </div>

          <div className="p-6 rounded-lg border border-border bg-surface-raised space-y-3">
            <h3 className="font-bold text-text text-lg">Modul Lepas-Pasang</h3>
            <p className="text-sm text-text-muted">
              Arsitektur modular mandiri yang dapat diverifikasi dan dihapus bersih tanpa sisa
              dependensi silang.
            </p>
          </div>
        </section>

        <section className="p-6 rounded-lg border border-border bg-surface space-y-4">
          <h3 className="font-bold text-text text-lg">Status Sistem Fondasi</h3>
          <div className="flex flex-wrap gap-3">
            <span className="inline-flex items-center px-3 py-1 rounded-md text-xs font-medium bg-secondary text-secondary-foreground">
              API: /api/v1
            </span>
            <span className="inline-flex items-center px-3 py-1 rounded-md text-xs font-medium bg-secondary text-secondary-foreground">
              PostgreSQL 16
            </span>
            <span className="inline-flex items-center px-3 py-1 rounded-md text-xs font-medium bg-secondary text-secondary-foreground">
              Vite + React 19
            </span>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface-raised px-6 py-6 text-center text-sm text-text-muted">
        <p>&copy; 2026 PT GiLabs Digital Solusindo. Seluruh hak cipta dilindungi.</p>
      </footer>
    </div>
  );
};

export default HomePage;

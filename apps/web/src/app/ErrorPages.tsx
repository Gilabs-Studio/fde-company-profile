import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, FileQuestion, ServerCrash, Home, ArrowLeft } from 'lucide-react';
import { Button } from '@/shared/ui/button';

export interface ErrorPageLayoutProps {
  code: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  actions?: React.ReactNode;
}

export const ErrorPageLayout: React.FC<ErrorPageLayoutProps> = ({
  code,
  title,
  description,
  icon,
  actions,
}) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-96 flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-circle bg-surface-raised border border-border flex items-center justify-center mb-6 shadow-sm">
        {icon}
      </div>
      <span className="text-sm font-bold uppercase tracking-wider text-primary mb-2">
        Error {code}
      </span>
      <h1 className="text-2xl sm:text-3xl font-bold text-text mb-3 tracking-tight">
        {title}
      </h1>
      <p className="text-base text-text-muted max-w-md mb-8 leading-relaxed">
        {description}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        {actions || (
          <>
            <Button
              variant="secondary"
              iconLeft={<ArrowLeft className="w-4 h-4" />}
              onClick={() => navigate(-1)}
            >
              Kembali
            </Button>
            <Button
              variant="primary"
              iconLeft={<Home className="w-4 h-4" />}
              onClick={() => navigate('/')}
            >
              Ke Dashboard
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export const ForbiddenPage: React.FC = () => {
  return (
    <ErrorPageLayout
      code="403"
      title="Akses Ditolak"
      description="Maaf, Anda tidak memiliki izin atau peran yang sesuai untuk membuka halaman ini. Silakan hubungi pemilik organisasi Anda jika membutuhkan akses."
      icon={<ShieldAlert className="w-8 h-8 text-danger" />}
    />
  );
};

export const NotFoundPage: React.FC = () => {
  return (
    <ErrorPageLayout
      code="404"
      title="Halaman Tidak Ditemukan"
      description="Halaman atau rute yang Anda tuju tidak tersedia atau mungkin telah dipindahkan ke tautan lain."
      icon={<FileQuestion className="w-8 h-8 text-warning" />}
    />
  );
};

export const ServerErrorPage: React.FC<{ error?: unknown; resetErrorBoundary?: () => void }> = ({
  error: _error,
  resetErrorBoundary,
}) => {
  const navigate = useNavigate();

  return (
    <ErrorPageLayout
      code="500"
      title="Terjadi Kesalahan Server"
      description="Sistem mengalami kendala tak terduga saat memproses permintaan Anda. Tim kami telah diberitahu dan sedang menanganinya."
      icon={<ServerCrash className="w-8 h-8 text-danger" />}
      actions={
        <div className="flex flex-wrap items-center justify-center gap-3">
          {resetErrorBoundary ? (
            <Button variant="primary" onClick={resetErrorBoundary}>
              Coba Muat Ulang
            </Button>
          ) : (
            <Button variant="primary" onClick={() => window.location.reload()}>
              Muat Ulang Halaman
            </Button>
          )}
          <Button
            variant="secondary"
            iconLeft={<Home className="w-4 h-4" />}
            onClick={() => navigate('/')}
          >
            Ke Dashboard
          </Button>
        </div>
      }
    />
  );
};

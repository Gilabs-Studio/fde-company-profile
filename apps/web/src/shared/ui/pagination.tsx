import * as React from 'react';
import { cn } from '@/shared/lib/cn';
import { Button } from './button';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  pageSize?: number;
  className?: string;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
  className,
}) => {
  if (totalPages <= 1 && !totalItems) return null;

  // Calculate range of page numbers to show
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const delta = 1;

    for (let i = 1; i <= totalPages; i++) {
      if (
        i === 1 ||
        i === totalPages ||
        (i >= currentPage - delta && i <= currentPage + delta)
      ) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== '...') {
        pages.push('...');
      }
    }
    return pages;
  };

  const pages = getPageNumbers();

  const startItem = totalItems && pageSize ? (currentPage - 1) * pageSize + 1 : null;
  const endItem =
    totalItems && pageSize ? Math.min(currentPage * pageSize, totalItems) : null;

  return (
    <nav
      role="navigation"
      aria-label="Navigasi Halaman"
      className={cn('flex flex-col sm:flex-row items-center justify-between gap-4 py-3', className)}
    >
      {totalItems !== undefined && startItem !== null && endItem !== null ? (
        <p className="text-xs text-text-muted">
          Menampilkan <span className="font-semibold text-text">{startItem}</span> -{' '}
          <span className="font-semibold text-text">{endItem}</span> dari{' '}
          <span className="font-semibold text-text">{totalItems}</span> data
        </p>
      ) : (
        <span />
      )}

      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Halaman sebelumnya"
        >
          <svg
            className="w-4 h-4 mr-1"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
          </svg>
          <span>Sebelumnya</span>
        </Button>

        <div className="hidden sm:flex items-center gap-1">
          {pages.map((page, index) => {
            if (page === '...') {
              return (
                <span
                  key={`ellipsis-${index}`}
                  className="px-2 py-1 text-sm text-text-muted select-none"
                >
                  ...
                </span>
              );
            }

            const pageNum = Number(page);
            const isCurrent = pageNum === currentPage;

            return (
              <Button
                key={pageNum}
                variant={isCurrent ? 'primary' : 'ghost'}
                size="sm"
                aria-current={isCurrent ? 'page' : undefined}
                aria-label={`Halaman ${pageNum}`}
                onClick={() => onPageChange(pageNum)}
                className="w-9 px-0"
              >
                {pageNum}
              </Button>
            );
          })}
        </div>

        <span className="sm:hidden text-xs text-text-muted px-2">
          {currentPage} / {totalPages}
        </span>

        <Button
          variant="outline"
          size="sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Halaman selanjutnya"
        >
          <span>Selanjutnya</span>
          <svg
            className="w-4 h-4 ml-1"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
          </svg>
        </Button>
      </div>
    </nav>
  );
};

Pagination.displayName = 'Pagination';

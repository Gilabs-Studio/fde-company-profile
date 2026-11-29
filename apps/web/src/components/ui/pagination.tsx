import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export interface PaginationBarProps {
  page: number;
  perPage: number;
  total: number;
  onPageChange: (page: number) => void;
  onPerPageChange?: (perPage: number) => void;
  perPageOptions?: number[];
  ariaLabel?: string;
  itemLabel?: string;
  className?: string;
}

function getPageNumbers(current: number, totalPages: number): number[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const start = Math.max(1, Math.min(current - 2, totalPages - 4));
  return Array.from({ length: 5 }, (_, i) => start + i);
}

export function PaginationBar({
  page,
  perPage,
  total,
  onPageChange,
  onPerPageChange,
  perPageOptions = [10, 20, 50],
  ariaLabel = "Navigasi halaman",
  itemLabel = "item",
  className,
}: PaginationBarProps) {
  const safePerPage = Math.max(1, perPage || 10);
  const totalPages = Math.max(1, Math.ceil(total / safePerPage));
  const safePage = Math.min(Math.max(1, page || 1), totalPages);
  const startItem = total === 0 ? 0 : (safePage - 1) * safePerPage + 1;
  const endItem = Math.min(safePage * safePerPage, total);
  const pages = getPageNumbers(safePage, totalPages);
  const selectId = React.useId();

  if (total === 0) {
    return null;
  }

  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-muted-foreground",
        className
      )}
    >
      <div className="flex items-center gap-3">
        <span className="tabular-nums">
          {startItem}-{endItem} dari {total} {itemLabel}
        </span>

        {onPerPageChange && (
          <div className="flex items-center gap-1.5">
            <label htmlFor={selectId} className="sr-only">
              Jumlah per halaman
            </label>
            <select
              id={selectId}
              value={safePerPage}
              onChange={(e) => onPerPageChange(Number(e.target.value))}
              className="h-8 rounded-lg border border-border bg-card px-2 text-xs text-foreground cursor-pointer"
            >
              {perPageOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt} / hal
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Halaman sebelumnya"
          className="min-h-[44px] sm:min-h-8 min-w-8 px-2 rounded-lg border border-border bg-card text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {pages.map((pNum) => {
          const isCurrent = pNum === safePage;
          return (
            <button
              key={pNum}
              type="button"
              onClick={() => onPageChange(pNum)}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "min-h-[44px] sm:min-h-8 min-w-8 px-2.5 rounded-lg border text-xs tabular-nums inline-flex items-center justify-center cursor-pointer transition-colors",
                isCurrent
                  ? "border-primary bg-primary text-primary-foreground font-semibold"
                  : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              {pNum}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label="Halaman berikutnya"
          className="min-h-[44px] sm:min-h-8 min-w-8 px-2 rounded-lg border border-border bg-card text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

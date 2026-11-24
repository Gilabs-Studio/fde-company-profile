import * as React from 'react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Select } from '@/shared/ui/select';
import { KIND_LABELS, PRIORITY_LABELS, STATUS_LABELS } from '../utils/status.utils';
import type { RequestFilterParams } from '../types/request.types';

export interface RequestFilterBarProps {
  filters: RequestFilterParams;
  onFilterChange: (key: keyof RequestFilterParams, value: string | undefined) => void;
  onReset: () => void;
  onCreateNew?: () => void;
  canCreate?: boolean;
  viewMode: 'list' | 'board';
  onToggleView: (mode: 'list' | 'board') => void;
}

export const RequestFilterBar: React.FC<RequestFilterBarProps> = ({
  filters,
  onFilterChange,
  onReset,
  onCreateNew,
  canCreate = true,
  viewMode,
  onToggleView,
}) => {
  const hasActiveFilters = Boolean(
    filters.search || filters.status || filters.kind || filters.priority
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex-1 max-w-md">
          <Input
            type="search"
            placeholder="Cari judul request..."
            value={filters.search || ''}
            onChange={(e) => onFilterChange('search', e.target.value || undefined)}
            aria-label="Cari judul request"
            size="sm"
            prefixIcon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            }
          />
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto">
          {/* View Mode Toggle */}
          <div className="inline-flex rounded-md border border-border p-0.5 bg-surface-raised" role="group" aria-label="Mode tampilan">
            <button
              type="button"
              className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-surface text-text shadow-sm'
                  : 'text-text-muted hover:text-text'
              }`}
              onClick={() => onToggleView('list')}
              aria-pressed={viewMode === 'list'}
            >
              Daftar
            </button>
            <button
              type="button"
              className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                viewMode === 'board'
                  ? 'bg-surface text-text shadow-sm'
                  : 'text-text-muted hover:text-text'
              }`}
              onClick={() => onToggleView('board')}
              aria-pressed={viewMode === 'board'}
            >
              Papan
            </button>
          </div>

          {canCreate && onCreateNew && (
            <Button
              variant="primary"
              size="sm"
              onClick={onCreateNew}
              className="cursor-pointer font-medium"
            >
              <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              Buat Request
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="w-36">
          <Select
            size="sm"
            value={filters.status || ''}
            onChange={(e) => onFilterChange('status', e.target.value || undefined)}
            aria-label="Filter status"
          >
            <option value="">Semua Status</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>

        <div className="w-36">
          <Select
            size="sm"
            value={filters.kind || ''}
            onChange={(e) => onFilterChange('kind', e.target.value || undefined)}
            aria-label="Filter jenis"
          >
            <option value="">Semua Jenis</option>
            {Object.entries(KIND_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>

        <div className="w-36">
          <Select
            size="sm"
            value={filters.priority || ''}
            onChange={(e) => onFilterChange('priority', e.target.value || undefined)}
            aria-label="Filter prioritas"
          >
            <option value="">Semua Prioritas</option>
            {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="text-xs text-text-muted hover:text-text cursor-pointer"
          >
            Reset Filter
          </Button>
        )}
      </div>
    </div>
  );
};

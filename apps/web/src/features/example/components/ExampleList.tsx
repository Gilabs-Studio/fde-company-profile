import * as React from 'react';
import { Button } from '@/shared/ui/button';
import type { ExampleItem } from '../types/example.types';
import { formatExampleItemSummary } from '../utils/example.utils';

export interface ExampleListProps {
  items?: ExampleItem[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onCreateNew: () => void;
}

export const ExampleList: React.FC<ExampleListProps> = ({
  items,
  isLoading,
  isError,
  onRetry,
  onCreateNew,
}) => {
  // Keadaan 1: Loading (Skeleton)
  if (isLoading) {
    return (
      <div className="space-y-4" data-testid="example-loading">
        <div className="h-10 bg-surface-raised rounded-md animate-pulse" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="p-4 rounded-lg border border-border bg-surface-raised animate-pulse space-y-2"
            >
              <div className="h-5 w-1/3 bg-border rounded" />
              <div className="h-4 w-2/3 bg-border rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Keadaan 2: Error (dengan tombol coba lagi)
  if (isError) {
    return (
      <div
        className="p-8 text-center rounded-lg border border-border bg-surface space-y-4"
        data-testid="example-error"
      >
        <p className="text-text font-medium">Gagal memuat daftar item contoh.</p>
        <p className="text-text-muted text-sm">
          Terjadi gangguan saat mengambil data dari server.
        </p>
        <Button variant="secondary" onClick={onRetry}>
          Coba Lagi
        </Button>
      </div>
    );
  }

  // Keadaan 3: Kosong / Empty state (dengan ajakan tindakan)
  if (!items || items.length === 0) {
    return (
      <div
        className="p-8 text-center rounded-lg border border-border bg-surface space-y-4"
        data-testid="example-empty"
      >
        <p className="text-text font-medium">Belum ada item contoh yang tersedia.</p>
        <p className="text-text-muted text-sm">
          Mulai tambahkan item contoh baru ke sistem.
        </p>
        <Button variant="primary" onClick={onCreateNew}>
          Buat Item Pertama
        </Button>
      </div>
    );
  }

  // Keadaan 4: Sukses (daftar data)
  return (
    <div className="space-y-4" data-testid="example-success">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-text">Daftar Item ({items.length})</h3>
        <Button variant="primary" size="sm" onClick={onCreateNew}>
          Tambah Item
        </Button>
      </div>
      <div className="grid gap-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="p-4 rounded-lg border border-border bg-surface hover:bg-surface-raised transition-colors"
          >
            <p className="font-semibold text-text">{formatExampleItemSummary(item)}</p>
            {item.description && (
              <p className="text-sm text-text-muted mt-1">{item.description}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

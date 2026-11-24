import * as React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import {
  ExampleList,
  useExampleItems,
  useCreateExampleItem,
  useExampleStore,
} from '@/features/example';

export const ExamplePage: React.FC = () => {
  const { data: items, isLoading, isError, refetch } = useExampleItems();
  const createMutation = useCreateExampleItem();
  const { isCreateDialogOpen, setCreateDialogOpen } = useExampleStore();

  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    createMutation.mutate(
      { name: name.trim(), description: description.trim() },
      {
        onSuccess: () => {
          setName('');
          setDescription('');
          setCreateDialogOpen(false);
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-surface text-text flex flex-col">
      <header className="border-b border-border bg-surface-raised px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Link
            to="/"
            className="text-text-muted hover:text-text font-medium text-sm transition-colors"
          >
            &larr; Kembali ke Beranda
          </Link>
          <span className="text-border">/</span>
          <h1 className="text-xl font-bold tracking-tight text-text">Modul Contoh</h1>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-6 py-8 space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-text">Item Contoh</h2>
          <p className="text-sm text-text-muted">
            Modul ini membuktikan kontrak modularitas, pemisahan logika, dan verifikasi penghapusan
            modul.
          </p>
        </div>

        {isCreateDialogOpen && (
          <form
            onSubmit={handleCreate}
            className="p-6 rounded-lg border border-border bg-surface-raised space-y-4"
          >
            <h3 className="font-semibold text-text">Tambah Item Baru</h3>
            <div className="space-y-2">
              <label htmlFor="name-input" className="block text-sm font-medium text-text">
                Nama Item
              </label>
              <input
                id="name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh nama item..."
                className="w-full px-3 py-2 rounded-md border border-border bg-surface text-text placeholder:text-text-muted text-sm focus-visible:ring-2 focus-visible:ring-focus-ring"
                required
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="desc-input" className="block text-sm font-medium text-text">
                Deskripsi (Opsional)
              </label>
              <input
                id="desc-input"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Deskripsi singkat..."
                className="w-full px-3 py-2 rounded-md border border-border bg-surface text-text placeholder:text-text-muted text-sm focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
            <div className="flex items-center space-x-3 pt-2">
              <Button type="submit" variant="primary" size="sm" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Menyimpan...' : 'Simpan'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateDialogOpen(false)}
              >
                Batal
              </Button>
            </div>
          </form>
        )}

        <ExampleList
          items={items}
          isLoading={isLoading}
          isError={isError}
          onRetry={() => refetch()}
          onCreateNew={() => setCreateDialogOpen(true)}
        />
      </main>
    </div>
  );
};

export default ExamplePage;

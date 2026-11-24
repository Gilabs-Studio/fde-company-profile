import * as React from 'react';
import { Rocket, Plus } from 'lucide-react';
import { Button } from '@/shared/ui/button';

export interface ReleaseEmptyStateProps {
  isStaff?: boolean;
  onCreateRelease?: () => void;
}

export const ReleaseEmptyState: React.FC<ReleaseEmptyStateProps> = ({
  isStaff = false,
  onCreateRelease,
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 md:p-12 text-center rounded-lg border border-dashed border-border bg-surface-raised">
      <div className="flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 text-primary mb-4">
        <Rocket className="w-7 h-7" aria-hidden="true" />
      </div>

      <h3 className="text-lg font-semibold text-text mb-2">
        Belum Ada Catatan Rilis
      </h3>

      <p className="text-sm text-text-muted max-w-md mb-6 leading-relaxed">
        Catatan rilis diterbitkan secara berkala setiap akhir siklus sprint delivery oleh tim
        rekayasa GiLabs. Catatan rilis pertama organisasi Anda akan muncul di sini setelah sprint
        perdana diselesaikan.
      </p>

      {isStaff && onCreateRelease && (
        <Button
          variant="primary"
          onClick={onCreateRelease}
          className="inline-flex items-center gap-2 cursor-pointer min-h-[44px]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Buat Catatan Rilis Pertama</span>
        </Button>
      )}
    </div>
  );
};

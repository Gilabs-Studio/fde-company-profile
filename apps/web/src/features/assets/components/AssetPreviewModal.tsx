import * as React from 'react';
import { Download, FileArchive, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { ExpiredAssetCard } from '@/shared/ui/expired-asset-card';
import { MarkdownText } from '@/shared/ui/markdown-text';
import { ProgressiveImage } from '@/shared/ui/progressive-image';
import {
  formatBytes,
  formatDateTimeID,
  formatRemainingDaysID,
} from '@/shared/lib/format';
import { getCategoryLabel, getFileTypeBadge } from '../utils/retention.utils';
import type { AssetItem } from '../types/assets.types';

export interface AssetPreviewModalProps {
  asset: AssetItem | null;
  isStaff: boolean;
  contentUrl: string | null;
  onClose: () => void;
  onExpireNow?: (assetId: string) => Promise<unknown> | void;
  isExpiring?: boolean;
}

export function AssetPreviewModal({
  asset,
  isStaff,
  contentUrl,
  onClose,
  onExpireNow,
  isExpiring = false,
}: AssetPreviewModalProps) {
  const [imgLoadFailed, setImgLoadFailed] = React.useState(false);

  React.useEffect(() => {
    setImgLoadFailed(false);
  }, [asset?.id, asset?.status]);

  if (!asset) return null;

  const isExpired = asset.status === 'expired' || imgLoadFailed;
  const isImage = asset.mime_type.startsWith('image/');

  return (
    <Modal
      isOpen={Boolean(asset)}
      onClose={onClose}
      title={asset.original_name}
    >
      <div className="space-y-3.5">
        {isExpired ? (
          <ExpiredAssetCard
            originalName={asset.original_name}
            category={asset.category}
            createdAt={asset.created_at}
            purgedAt={asset.purged_at}
            expiresAt={asset.expires_at}
            dbPurgeAt={asset.db_purge_at}
          />
        ) : isImage && contentUrl ? (
          <div className="rounded-xl border border-border bg-surface-sunken overflow-hidden flex items-center justify-center max-h-96">
            <ProgressiveImage
              src={contentUrl}
              alt={asset.original_name}
              decoding="async"
              onError={() => setImgLoadFailed(true)}
              wrapperClassName="inline-flex items-center justify-center max-h-96 max-w-full"
              className="max-h-96 w-auto max-w-full object-contain"
            />
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-surface-raised p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                <FileArchive className="h-5 w-5 text-foreground" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-semibold text-foreground truncate">
                  {asset.original_name}
                </div>
                <div className="text-xs text-muted-foreground tabular-nums">
                  {getCategoryLabel(asset.category)} · {getFileTypeBadge(asset)} · {formatBytes(asset.size_bytes)}
                </div>
              </div>
            </div>
            {contentUrl && (
              <a
                href={contentUrl}
                download={asset.original_name}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary-hover transition-colors cursor-pointer shrink-0 min-h-9"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Unduh</span>
              </a>
            )}
          </div>
        )}

        {asset.note && (
          <div className="rounded-xl border border-border/60 bg-surface-raised p-3">
            <MarkdownText content={asset.note} />
          </div>
        )}

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs rounded-xl border border-border/60 bg-surface p-3">
          <div>
            <dt className="text-muted-foreground">Diunggah</dt>
            <dd className="font-medium text-foreground">
              {asset.uploaded_by_name} · {formatDateTimeID(asset.created_at)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Ukuran</dt>
            <dd className="font-medium text-foreground tabular-nums">
              {isExpired ? '0 B' : formatBytes(asset.size_bytes)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Hapus Storage</dt>
            <dd className="font-medium text-warning tabular-nums">
              {isExpired
                ? formatDateTimeID(asset.purged_at || asset.expires_at)
                : `${formatDateTimeID(asset.expires_at)} (${formatRemainingDaysID(asset.expires_at)})`}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Hapus DB</dt>
            <dd className="font-medium text-foreground tabular-nums">
              {formatDateTimeID(asset.db_purge_at)} ({formatRemainingDaysID(asset.db_purge_at)})
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div>
            {isStaff && !isExpired && onExpireNow && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                isLoading={isExpiring}
                onClick={() => void onExpireNow(asset.id)}
                className="text-destructive hover:bg-danger-subtle"
              >
                <Trash2 className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                <span>Hapus Storage</span>
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!isExpired && contentUrl && (
              <a
                href={contentUrl}
                download={asset.original_name}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface-raised hover:bg-muted text-xs font-medium text-foreground cursor-pointer min-h-9"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Unduh</span>
              </a>
            )}
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Tutup
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

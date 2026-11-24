import * as React from 'react';
import {
  ArrowLeft,
  Calendar,
  Sparkles,
  TrendingUp,
  Wrench,
  User,
  Edit3,
  Send,
  FileCode2,
} from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { StatusPill } from '@/shared/ui/status-pill';
import { formatDate } from '@/shared/lib/format';
import type { Release, ReleaseItem } from '../types/releases.types';

export interface ReleaseDetailProps {
  release: Release;
  isStaff?: boolean;
  onBack: () => void;
  onEditRelease?: () => void;
  onPublishRelease?: () => void;
  isPublishing?: boolean;
}

export const ReleaseDetail: React.FC<ReleaseDetailProps> = ({
  release,
  isStaff = false,
  onBack,
  onEditRelease,
  onPublishRelease,
  isPublishing = false,
}) => {
  const isDraft = release.status === 'draft';
  const isUpdated =
    release.status === 'published' &&
    release.published_at !== null &&
    new Date(release.updated_at).getTime() > new Date(release.published_at).getTime();

  const items = release.items ?? [];
  const features = items.filter((it) => it.kind === 'feature');
  const improvements = items.filter((it) => it.kind === 'improvement');
  const bugfixes = items.filter((it) => it.kind === 'bugfix');

  const renderItemGroup = (
    title: string,
    groupItems: ReleaseItem[],
    icon: React.ComponentType<{ className?: string }>,
    accentClass: string,
    badgeVariant: 'success' | 'info' | 'warning'
  ) => {
    if (groupItems.length === 0) return null;
    const Icon = icon;

    return (
      <section className="space-y-4">
        <div className="flex items-center gap-2.5 pb-2 border-b border-border">
          <div className={`p-1.5 rounded ${accentClass}`}>
            <Icon className="w-4 h-4" aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-text">{title}</h3>
          <Badge variant={badgeVariant}>{groupItems.length}</Badge>
        </div>

        <ul className="space-y-3">
          {groupItems.map((item) => (
            <li
              key={item.id}
              className="p-4 rounded-lg border border-border bg-surface hover:border-border-strong transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-text text-sm md:text-base">
                      {item.title_snapshot}
                    </span>
                    {item.request_ref && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono bg-surface-raised border border-border text-text-muted">
                        <FileCode2 className="w-3 h-3" aria-hidden="true" />
                        <span>{item.request_ref}</span>
                      </span>
                    )}
                  </div>
                  {item.note && (
                    <p className="text-sm text-text-muted leading-relaxed whitespace-pre-line pt-1">
                      {item.note}
                    </p>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    );
  };

  return (
    <article className="space-y-8 max-w-4xl mx-auto">
      {/* Top Navigation & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="self-start inline-flex items-center gap-1.5 cursor-pointer text-text-muted hover:text-text min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Linimasa</span>
        </Button>

        {isStaff && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {onEditRelease && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onEditRelease}
                className="cursor-pointer inline-flex items-center gap-1.5 min-h-[44px]"
              >
                <Edit3 className="w-4 h-4" aria-hidden="true" />
                <span>Sunting Rilis</span>
              </Button>
            )}
            {isDraft && onPublishRelease && (
              <Button
                variant="primary"
                size="sm"
                disabled={isPublishing}
                onClick={onPublishRelease}
                className="cursor-pointer inline-flex items-center gap-1.5 min-h-[44px]"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{isPublishing ? 'Menerbitkan...' : 'Terbitkan Rilis'}</span>
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Main Release Header */}
      <header className="space-y-4 pb-6 border-b border-border">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-text">
            {release.title}
          </h1>
          {isDraft ? (
            <StatusPill status="pending">Draft</StatusPill>
          ) : (
            <StatusPill status="active">Terbit</StatusPill>
          )}
          {isUpdated && <Badge variant="info">Diperbarui</Badge>}
        </div>

        <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-xs md:text-sm text-text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>
              Periode Sprint: {formatDate(release.period_start)} – {formatDate(release.period_end)}
            </span>
          </span>

          {release.published_at && (
            <>
              <span aria-hidden="true">•</span>
              <span>Diterbitkan: {formatDate(release.published_at)}</span>
            </>
          )}

          {release.created_by && (
            <>
              <span aria-hidden="true">•</span>
              <span className="inline-flex items-center gap-1">
                <User className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Disiapkan oleh: {release.created_by}</span>
              </span>
            </>
          )}
        </div>
      </header>

      {/* Summary Section */}
      {release.summary && (
        <section className="p-5 md:p-6 rounded-lg bg-surface-raised border border-border">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-text-muted mb-2">
            Ringkasan Eksekutif
          </h2>
          <p className="text-base text-text leading-relaxed whitespace-pre-line">
            {release.summary}
          </p>
        </section>
      )}

      {/* Grouped Items Sections */}
      <div className="space-y-8">
        {renderItemGroup(
          'Fitur Baru',
          features,
          Sparkles,
          'bg-success-subtle text-success',
          'success'
        )}

        {renderItemGroup(
          'Peningkatan Performa & Kapabilitas',
          improvements,
          TrendingUp,
          'bg-info-subtle text-info',
          'info'
        )}

        {renderItemGroup(
          'Perbaikan Bug & Keandalan',
          bugfixes,
          Wrench,
          'bg-warning-subtle text-warning',
          'warning'
        )}

        {items.length === 0 && (
          <div className="text-center py-10 text-text-muted text-sm italic">
            Belum ada rincian item pekerjaan yang tercatat pada rilis ini.
          </div>
        )}
      </div>
    </article>
  );
};

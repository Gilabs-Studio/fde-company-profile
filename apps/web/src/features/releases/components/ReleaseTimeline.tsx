import * as React from 'react';
import {
  Rocket,
  Calendar,
  Sparkles,
  TrendingUp,
  Wrench,
  ChevronRight,
  Edit3,
  Send,
} from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { StatusPill } from '@/shared/ui/status-pill';
import { formatDate } from '@/shared/lib/format';
import type { Release } from '../types/releases.types';

export interface ReleaseTimelineProps {
  releases: Release[];
  isStaff?: boolean;
  onSelectRelease: (id: string) => void;
  onEditRelease?: (release: Release) => void;
  onPublishRelease?: (id: string) => void;
  isPublishing?: boolean;
}

export const ReleaseTimeline: React.FC<ReleaseTimelineProps> = ({
  releases,
  isStaff = false,
  onSelectRelease,
  onEditRelease,
  onPublishRelease,
  isPublishing = false,
}) => {
  if (releases.length === 0) {
    return null;
  }

  return (
    <div className="relative pl-6 md:pl-8 space-y-8 before:absolute before:left-2.5 md:before:left-3.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-border">
      {releases.map((release) => {
        const isDraft = release.status === 'draft';
        const isUpdated =
          release.status === 'published' &&
          release.published_at !== null &&
          new Date(release.updated_at).getTime() > new Date(release.published_at).getTime();

        const items = release.items ?? [];
        const featureCount = items.filter((it) => it.kind === 'feature').length;
        const improvementCount = items.filter((it) => it.kind === 'improvement').length;
        const bugfixCount = items.filter((it) => it.kind === 'bugfix').length;

        return (
          <div key={release.id} className="relative group">
            {/* Timeline Node Marker */}
            <div
              className={`absolute -left-6 md:-left-8 top-1.5 flex items-center justify-center w-5 h-5 md:w-7 md:h-7 rounded-full border-2 bg-surface transition-colors ${
                isDraft
                  ? 'border-warning text-warning'
                  : isUpdated
                    ? 'border-info text-info'
                    : 'border-primary text-primary'
              }`}
              aria-hidden="true"
            >
              <Rocket className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" />
            </div>

            {/* Timeline Card */}
            <div className="rounded-lg border border-border bg-surface p-5 md:p-6 shadow-sm hover:border-border-strong transition-all">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h3 className="text-base md:text-lg font-semibold text-text">
                      {release.title}
                    </h3>
                    {isDraft ? (
                      <StatusPill status="pending">Draft</StatusPill>
                    ) : (
                      <StatusPill status="active">Terbit</StatusPill>
                    )}
                    {isUpdated && (
                      <Badge variant="info">
                        Diperbarui
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs md:text-sm text-text-muted flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        Periode: {formatDate(release.period_start)} – {formatDate(release.period_end)}
                      </span>
                    </span>
                    {release.published_at && (
                      <>
                        <span aria-hidden="true">•</span>
                        <span>Diterbitkan: {formatDate(release.published_at)}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Staf Quick Actions if Draft */}
                {isStaff && isDraft && (
                  <div className="flex items-center gap-2 self-start">
                    {onEditRelease && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onEditRelease(release)}
                        className="cursor-pointer min-h-[44px]"
                      >
                        <Edit3 className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                        <span>Sunting</span>
                      </Button>
                    )}
                    {onPublishRelease && (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={isPublishing}
                        onClick={() => onPublishRelease(release.id)}
                        className="cursor-pointer min-h-[44px]"
                      >
                        <Send className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                        <span>Terbitkan</span>
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {/* Summary */}
              {release.summary && (
                <p className="text-sm text-text-muted line-clamp-2 mb-4 leading-relaxed">
                  {release.summary}
                </p>
              )}

              {/* Items Breakdown Pills & Navigation */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-border">
                <div className="flex items-center gap-2 flex-wrap">
                  {featureCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-success-subtle text-success">
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      <span>{featureCount} Fitur</span>
                    </span>
                  )}
                  {improvementCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-info-subtle text-info">
                      <TrendingUp className="w-3 h-3" aria-hidden="true" />
                      <span>{improvementCount} Peningkatan</span>
                    </span>
                  )}
                  {bugfixCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-warning-subtle text-warning">
                      <Wrench className="w-3 h-3" aria-hidden="true" />
                      <span>{bugfixCount} Perbaikan</span>
                    </span>
                  )}
                  {items.length === 0 && (
                    <span className="text-xs text-text-muted italic">
                      Belum ada rincian item pekerjaan
                    </span>
                  )}
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onSelectRelease(release.id)}
                  className="cursor-pointer inline-flex items-center gap-1 text-primary hover:text-primary-hover min-h-[44px]"
                >
                  <span>Baca Selengkapnya</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

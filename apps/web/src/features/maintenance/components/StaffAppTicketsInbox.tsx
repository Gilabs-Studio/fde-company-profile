import * as React from 'react';
import { CheckCircle2, Paperclip } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { cn } from '@/shared/lib/cn';
import { formatDateID } from '@/shared/lib/format';
import type { AppTicket } from '../types/maintenance.types';

export interface StaffAppTicketsInboxProps {
  tickets: AppTicket[];
  onResolve: (ticket: AppTicket) => void;
  title?: string;
}

export function StaffAppTicketsInbox({
  tickets,
  onResolve,
  title = 'Laporan & Perubahan Aplikasi',
}: StaffAppTicketsInboxProps) {
  if (tickets.length === 0) return null;

  return (
    <section
      aria-label={title}
      className="rounded-2xl border border-border bg-card overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-semibold text-foreground truncate">{title}</h2>
          <span className="px-2 py-0.5 rounded-full bg-warning-subtle text-warning text-xs font-semibold tabular-nums">
            {tickets.length}
          </span>
        </div>
        <span className="text-xs text-muted-foreground hidden sm:inline">
          Selesaikan untuk langsung mencatat ke timeline aplikasi
        </span>
      </div>

      <ul className="divide-y divide-border/60">
        {tickets.map((t) => {
          const isBug = t.kind === 'bug';
          return (
            <li
              key={t.id}
              className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-surface-raised/40 transition-colors"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      'px-2 py-0.5 rounded-full text-xs font-medium',
                      isBug
                        ? 'bg-danger-subtle text-danger'
                        : 'bg-info-subtle text-info'
                    )}
                  >
                    {isBug ? 'Lapor Masalah' : 'Minta Ubah'}
                  </span>
                  <Link
                    href={`/apps/${t.app_id}`}
                    className="text-xs font-semibold text-foreground hover:text-primary hover:underline cursor-pointer"
                  >
                    {t.app_name_snapshot || 'Aplikasi'}
                  </Link>
                  {t.org_name_snapshot && (
                    <span className="text-xs text-muted-foreground">
                      · {t.org_name_snapshot}
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground tabular-nums">
                    · {formatDateID(t.created_at)}
                  </span>
                </div>

                <p className="text-sm font-medium text-foreground">{t.title}</p>

                {t.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {t.description}
                  </p>
                )}

                {t.attachments && t.attachments.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {t.attachments.map((att) => (
                      <a
                        key={att.asset_id}
                        href={`/api/v1/staff/assets/${encodeURIComponent(att.asset_id)}/content`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-border bg-surface-raised text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      >
                        <Paperclip className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="max-w-40 truncate">{att.name}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onResolve(t)}
                  className="min-h-[44px] sm:min-h-8"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                  <span>Selesaikan</span>
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

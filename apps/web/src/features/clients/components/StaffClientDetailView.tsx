import * as React from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Hash,
  Image as ImageIcon,
  Layers,
  Phone,
  Shield,
  Upload,
  Users,
} from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/shared/lib/cn';
import { formatDateID, formatIDR } from '@/shared/lib/format';
import { isProjectCompleted } from '@/shared/lib/projectMeta';
import type { TodaySlotSummary } from '@/shared/lib/slotCapacity';
import { ProjectBriefMeta, SlotUsageBadge } from '@/shared/ui';
import type {
  StaffClientDirectoryItem,
  StaffClientProjectItem,
  StaffOrgInvite,
  StaffOrgMember,
} from '../types/clients.types';

export interface StaffClientDetailViewProps {
  client: StaffClientDirectoryItem | null;
  members: StaffOrgMember[];
  invites: StaffOrgInvite[];
  projects: StaffClientProjectItem[];
  todaySlotSummary?: TodaySlotSummary;
  showProjectsSection?: boolean;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onOpenProjectWorkspace?: (projectId: string) => void;
  onOpenUploadProof?: () => void;
  onOpenDeliverSource?: () => void;
  assetsSlot?: React.ReactNode;
}

const REQUEST_STATUS_META: Record<string, { label: string; textClass: string }> = {
  inbox: { label: 'Baru', textClass: 'text-warning' },
  planned: { label: 'Terjadwal', textClass: 'text-info' },
  active: { label: 'Dikerjakan', textClass: 'text-info' },
  in_review: { label: 'Review', textClass: 'text-warning' },
  done: { label: 'Selesai', textClass: 'text-success' },
};

function getSubscriptionStatusLabel(status: string): { label: string; toneClass: string } {
  if (status === 'active') return { label: 'Aktif', toneClass: 'bg-success-subtle text-success' };
  if (status === 'pending') return { label: 'Pending', toneClass: 'bg-warning-subtle text-warning' };
  if (status === 'expired') return { label: 'Kedaluwarsa', toneClass: 'bg-danger-subtle text-danger' };
  if (status === 'paused') return { label: 'Dijeda', toneClass: 'bg-secondary text-muted-foreground' };
  return { label: 'Belum aktif', toneClass: 'bg-secondary text-muted-foreground' };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function StaffClientDetailView({
  client,
  members,
  invites,
  projects,
  todaySlotSummary,
  showProjectsSection = true,
  isLoading,
  isError,
  onRetry,
  onOpenProjectWorkspace,
  onOpenUploadProof,
  onOpenDeliverSource,
  assetsSlot,
}: StaffClientDetailViewProps) {
  if (isLoading) {
    return (
      <div className="w-full max-w-7xl mx-auto py-4 space-y-5">
        <Skeleton className="h-12 w-full rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-4">
            <Skeleton className="h-64 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !client) {
    return (
      <div className="w-full max-w-7xl mx-auto py-4">
        <div className="rounded-xl border border-border bg-card p-8 text-center space-y-3">
          <p className="text-xs text-destructive">Gagal memuat detail klien.</p>
          <div className="flex items-center justify-center gap-2">
            <Link
              href="/clients"
              className="px-3 py-1.5 rounded-lg border border-border text-xs text-foreground hover:bg-muted cursor-pointer"
            >
              Kembali ke Klien
            </Link>
            <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
              Coba Lagi
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const subMeta = getSubscriptionStatusLabel(client.subscription_status);
  const completedProjects = projects.filter((p) =>
    isProjectCompleted(p.status, p.roadmap_done, p.roadmap_total)
  ).length;
  const periodText =
    client.period_start && client.period_end
      ? `${formatDateID(client.period_start)} s/d ${formatDateID(client.period_end)}`
      : '-';
  const primaryWhatsapp =
    members.find((m) => m.role === 'client_owner' && m.user?.whatsapp)?.user?.whatsapp ||
    members.find((m) => m.user?.whatsapp)?.user?.whatsapp ||
    '';
  const primaryWaHref = primaryWhatsapp
    ? `https://wa.me/${primaryWhatsapp.replace(/[^\d]/g, '')}`
    : '';

  return (
    <div className="w-full max-w-7xl mx-auto py-3 space-y-5">
      {/* Top Action Header (Matches 2-Column Inspector Reference) */}
      <header className="pb-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <Link
            href="/clients"
            aria-label="Kembali ke daftar klien"
            className="mt-0.5 h-8 w-8 rounded-lg border border-border bg-card hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>

          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <nav aria-label="Breadcrumbs" className="breadcrumb-trail text-xs text-muted-foreground">
                <ol>
                  <li>
                    <Link href="/clients" className="hover:text-foreground hover:underline cursor-pointer">
                      Klien
                    </Link>
                  </li>
                  <li>
                    <Link
                      href={`/clients/${client.org_id}`}
                      aria-current="page"
                      className="text-foreground font-semibold cursor-pointer"
                    >
                      {client.name}
                    </Link>
                  </li>
                </ol>
              </nav>
              <span
                className={cn(
                  'px-2 py-0.5 rounded-md text-xs font-medium',
                  client.org_status === 'active'
                    ? 'bg-success-subtle text-success'
                    : 'bg-danger-subtle text-danger'
                )}
              >
                {client.org_status === 'active' ? 'Aktif' : 'Ditangguhkan'}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <h1 className="sr-only">{client.name}</h1>
              <span className="font-mono">{client.slug}</span>
              <span>·</span>
              <span>{client.plan_name || 'Tanpa Paket'}</span>
              <span>·</span>
              <span className="tabular-nums">{client.active_slot_limit} slot</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenUploadProof && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onOpenUploadProof}
              className="min-h-[44px] sm:min-h-9"
            >
              <ImageIcon className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
              <span>Upload Bukti</span>
            </Button>
          )}
          {onOpenDeliverSource && (
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={onOpenDeliverSource}
              className="min-h-[44px] sm:min-h-9"
            >
              <Upload className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
              <span>Deliver Source Code</span>
            </Button>
          )}
        </div>
      </header>

      {/* Main 2-Column Asymmetric Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN */}
        <div className={cn('space-y-5 min-w-0', showProjectsSection ? 'lg:col-span-8' : 'lg:col-span-7')}>
          {showProjectsSection ? (
            <>
              {/* Panel 1: Workspace Project Trace List */}
              <section
                aria-labelledby="client-projects-heading"
                className="rounded-xl border border-border bg-card overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-border/60 flex items-center justify-between gap-2">
                  <div>
                    <h2 id="client-projects-heading" className="text-sm font-semibold text-foreground">
                      Workspace Project
                    </h2>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {completedProjects} dari {projects.length} selesai
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {projects.length} project
                  </span>
                </div>

                {projects.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Belum ada project untuk klien ini.
                  </div>
                ) : (
                  <ol className="p-4 space-y-3">
                    {projects.map((proj, idx) => {
                      const isDone = isProjectCompleted(
                        proj.status,
                        proj.roadmap_done,
                        proj.roadmap_total
                      );
                      const effectiveStatus = isDone ? 'done' : proj.status;
                      const statusMeta = REQUEST_STATUS_META[effectiveStatus] || {
                        label: effectiveStatus,
                        textClass: 'text-muted-foreground',
                      };
                      return (
                        <li key={proj.id} className="relative flex gap-3">
                          <div className="flex flex-col items-center pt-1 shrink-0">
                            {isDone ? (
                              <CheckCircle2
                                className="h-4 w-4 text-success shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <Circle
                                className="h-4 w-4 text-muted-foreground shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            {idx < projects.length - 1 && (
                              <div className="w-px flex-1 bg-border/70 mt-1.5" aria-hidden="true" />
                            )}
                          </div>

                          <div className="flex-1 min-w-0 pb-1 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-foreground truncate">
                                {proj.title}
                              </span>
                              <span className={cn('text-xs font-medium shrink-0', statusMeta.textClass)}>
                                {statusMeta.label}
                              </span>
                            </div>

                            <Link
                              href={`/workspace?request=${proj.id}&org=${client.org_id}`}
                              onClick={() => onOpenProjectWorkspace?.(proj.id)}
                              className="min-h-[44px] sm:min-h-10 px-3 py-2 rounded-lg border border-border/70 bg-surface-raised/60 hover:bg-muted/50 flex items-center justify-between gap-3 transition-colors cursor-pointer text-xs"
                            >
                              <span className="text-muted-foreground tabular-nums truncate">
                                Prioritas #{idx + 1}
                                {proj.roadmap_total > 0
                                  ? ` · ${proj.roadmap_done}/${proj.roadmap_total} fitur selesai`
                                  : ' · Belum ada fitur'}
                                {proj.estimated_duration ? ` · ${proj.estimated_duration}` : ''}
                              </span>
                              <ChevronRight
                                className="h-3.5 w-3.5 text-muted-foreground shrink-0"
                                aria-hidden="true"
                              />
                            </Link>

                            <ProjectBriefMeta
                              compact
                              priority={proj.priority}
                              uiStyle={proj.ui_style}
                              uiStyleNote={proj.ui_style_note}
                              colorTheme={proj.color_theme}
                              secondaryColor={proj.secondary_color}
                              accentColor={proj.accent_color}
                              kind={proj.kind}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              {/* Panel 2: Client Assets */}
              {assetsSlot && (
                <section aria-label="Asset Klien" className="min-w-0">
                  {assetsSlot}
                </section>
              )}
            </>
          ) : (
            <section
              aria-labelledby="admin-client-team-heading"
              className="rounded-xl border border-border bg-card overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-border/60 flex items-center justify-between gap-2">
                <div>
                  <h2 id="admin-client-team-heading" className="text-sm font-semibold text-foreground">
                    Anggota Tim Klien
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Daftar akun pengguna dan undangan organisasi {client.name}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {members.length} anggota
                </span>
              </div>

              <div className="p-4 space-y-2">
                {members.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">
                    Belum ada anggota terdaftar di organisasi ini.
                  </p>
                ) : (
                  members.map((m) => {
                    const displayName = m.user?.name || m.user_id;
                    return (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border border-border/60 bg-surface-raised/60 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="h-7 w-7 rounded-full bg-secondary text-foreground text-xs font-semibold flex items-center justify-center shrink-0">
                            {getInitials(displayName)}
                          </span>
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-semibold text-foreground truncate">
                              {displayName}
                            </div>
                            {m.user?.email && (
                              <div className="text-muted-foreground truncate">{m.user.email}</div>
                            )}
                            {m.user?.whatsapp && (
                              <div className="text-muted-foreground truncate tabular-nums">
                                WA: {m.user.whatsapp}
                              </div>
                            )}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-secondary text-foreground font-medium shrink-0">
                          {m.role === 'client_owner' ? 'Owner' : 'Member'}
                        </span>
                      </div>
                    );
                  })
                )}

                {invites.length > 0 && (
                  <div className="pt-2 space-y-1.5">
                    <div className="text-xs font-medium text-muted-foreground">
                      Undangan Tertunda ({invites.length})
                    </div>
                    {invites.map((inv) => (
                      <div
                        key={inv.id}
                        className="px-3 py-2 rounded-lg border border-border/50 text-xs text-muted-foreground truncate"
                      >
                        {inv.email}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN: Sticky Key-Value Inspector Card */}
        <aside className={cn('lg:sticky lg:top-5 space-y-4', showProjectsSection ? 'lg:col-span-4' : 'lg:col-span-5')}>
          <section
            aria-labelledby="client-settings-heading"
            className="rounded-xl border border-border bg-card overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-border/60">
              <h2 id="client-settings-heading" className="text-sm font-semibold text-foreground">
                Detail Organisasi
              </h2>
            </div>

            <dl className="divide-y divide-border/60 text-xs">
              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Status Langganan</dt>
                <dd>
                  <span className={cn('px-2 py-0.5 rounded-md font-medium', subMeta.toneClass)}>
                    {subMeta.label}
                  </span>
                </dd>
              </div>

              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Slug</dt>
                <dd className="font-mono text-foreground truncate">{client.slug}</dd>
              </div>

              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">WhatsApp Klien</dt>
                <dd className="font-medium text-foreground inline-flex items-center gap-1.5 tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                  {primaryWhatsapp ? (
                    <a
                      href={primaryWaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-success hover:underline cursor-pointer"
                    >
                      {primaryWhatsapp}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">Belum diisi</span>
                  )}
                </dd>
              </div>

              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Paket</dt>
                <dd className="font-medium text-foreground inline-flex items-center gap-1.5 text-right">
                  <Layers className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                  <span>
                    {client.plan_name || 'Belum aktif'}
                    {client.price_idr && client.price_idr > 0 ? ` · ${formatIDR(client.price_idr)}` : ''}
                  </span>
                </dd>
              </div>

              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Batas Slot</dt>
                <dd className="font-medium text-foreground tabular-nums flex flex-col items-end gap-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Hash className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                    <span>{client.active_slot_limit} slot aktif</span>
                  </span>
                  {todaySlotSummary && todaySlotSummary.limit > 0 && (
                    <SlotUsageBadge summary={todaySlotSummary} compact />
                  )}
                </dd>
              </div>

              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Sisa Masa Aktif</dt>
                <dd className="font-medium text-foreground tabular-nums inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                  <span>
                    {client.days_remaining && client.days_remaining > 0
                      ? `${client.days_remaining} hari`
                      : '-'}
                  </span>
                </dd>
              </div>

              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Periode</dt>
                <dd className="font-medium text-foreground tabular-nums text-right">
                  {periodText}
                </dd>
              </div>

              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Status Org</dt>
                <dd className="font-medium text-foreground inline-flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                  <span>{client.org_status === 'active' ? 'Aktif' : 'Ditangguhkan'}</span>
                </dd>
              </div>

              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Terdaftar</dt>
                <dd className="font-medium text-foreground tabular-nums inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                  <span>{formatDateID(client.created_at)}</span>
                </dd>
              </div>

              {showProjectsSection && (
                /* Team Members (Owners style from Reference Image 1) */
                <div className="px-4 py-3 space-y-2">
                  <dt className="text-muted-foreground flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Anggota Tim</span>
                    </span>
                    <span className="tabular-nums">{members.length}</span>
                  </dt>
                  <dd className="space-y-1.5">
                    {members.length === 0 ? (
                      <span className="text-muted-foreground">Belum ada anggota</span>
                    ) : (
                      members.map((m) => {
                        const displayName = m.user?.name || m.user_id;
                        return (
                          <div
                            key={m.id}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-border/60 bg-surface-raised/60"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="h-5 w-5 rounded-full bg-secondary text-foreground text-xs font-semibold flex items-center justify-center shrink-0">
                                {getInitials(displayName)}
                              </span>
                              <div className="min-w-0">
                                <div className="font-medium text-foreground truncate">
                                  {displayName}
                                </div>
                                {m.user?.email && (
                                  <div className="text-muted-foreground truncate">
                                    {m.user.email}
                                  </div>
                                )}
                                {m.user?.whatsapp && (
                                  <div className="text-muted-foreground truncate tabular-nums">
                                    WA: {m.user.whatsapp}
                                  </div>
                                )}
                              </div>
                            </div>
                            <span className="text-muted-foreground shrink-0">
                              {m.role === 'client_owner' ? 'Owner' : 'Member'}
                            </span>
                          </div>
                        );
                      })
                    )}

                    {invites.length > 0 && (
                      <details className="pt-1">
                        <summary className="text-muted-foreground hover:text-foreground cursor-pointer select-none">
                          Undangan tertunda ({invites.length})
                        </summary>
                        <div className="mt-1.5 space-y-1">
                          {invites.map((inv) => (
                            <div
                              key={inv.id}
                              className="px-2.5 py-1.5 rounded-lg border border-border/50 text-muted-foreground truncate"
                            >
                              {inv.email}
                            </div>
                          ))}
                        </div>
                      </details>
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}

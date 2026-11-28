import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { NumericInput } from '@/components/ui/numeric-input';
import { formatDateID, formatIDR } from '@/shared/lib/format';
import {
  MAINTENANCE_TIER_CATALOG,
  computeComplexityRecommendation,
  getTierSpec,
} from '../utils/pricing';
import type {
  ActivateDeployPayload,
  ComplexityAssessment,
  MaintenanceTier,
  ServerItem,
  StaffDeployRequest,
  SubmitDeployQuotePayload,
} from '../types/maintenance.types';

export interface StaffQuoteDeployModalProps {
  isOpen: boolean;
  onClose: () => void;
  deployRequest: StaffDeployRequest | null;
  servers: ServerItem[];
  onSaveReadiness: (
    id: string,
    payload: {
      ready_backup: boolean;
      ready_monitoring: boolean;
      ready_security: boolean;
      ready_docs: boolean;
    }
  ) => Promise<unknown>;
  onSubmitQuote: (id: string, payload: SubmitDeployQuotePayload) => Promise<unknown>;
  onReject: (id: string, note: string) => Promise<unknown>;
  onActivate: (id: string, payload: ActivateDeployPayload) => Promise<unknown>;
  isMutating?: boolean;
  errorMessage?: string | null;
}

export function StaffQuoteDeployModal({
  isOpen,
  onClose,
  deployRequest,
  servers,
  onSaveReadiness,
  onSubmitQuote,
  onReject,
  onActivate,
  isMutating = false,
  errorMessage,
}: StaffQuoteDeployModalProps) {
  const modId = React.useId();
  const intId = React.useId();
  const userId = React.useId();
  const uptimeId = React.useId();
  const tierId = React.useId();
  const setupId = React.useId();
  const monthlyId = React.useId();
  const thirdId = React.useId();
  const hoursId = React.useId();
  const quoteNoteId = React.useId();
  const srvId = React.useId();
  const urlId = React.useId();
  const stackId = React.useId();
  const verId = React.useId();
  const sslId = React.useId();
  const domId = React.useId();

  const [assessment, setAssessment] = React.useState<ComplexityAssessment>({
    module_level: '1_2',
    integration_level: 'none',
    sensitive_data: false,
    user_scale: 'small',
    uptime_need: 'standard',
  });
  const [readyBackup, setReadyBackup] = React.useState(false);
  const [readyMonitoring, setReadyMonitoring] = React.useState(false);
  const [readySecurity, setReadySecurity] = React.useState(false);
  const [readyDocs, setReadyDocs] = React.useState(false);

  const [quotedTier, setQuotedTier] = React.useState<MaintenanceTier>('basic');
  const [setupFee, setSetupFee] = React.useState('1000000');
  const [monthlyPrice, setMonthlyPrice] = React.useState('1500000');
  const [thirdPartyEst, setThirdPartyEst] = React.useState('0');
  const [includedHours, setIncludedHours] = React.useState('2');
  const [quoteNote, setQuoteNote] = React.useState('');

  const [selectedServerId, setSelectedServerId] = React.useState('');
  const [appUrl, setAppUrl] = React.useState('');
  const [stack, setStack] = React.useState('');
  const [currentVersion, setCurrentVersion] = React.useState('v1.0.0');
  const [sslExpiresAt, setSslExpiresAt] = React.useState('');
  const [domainExpiresAt, setDomainExpiresAt] = React.useState('');
  const [isRejectingMode, setIsRejectingMode] = React.useState(false);
  const [rejectNote, setRejectNote] = React.useState('');

  React.useEffect(() => {
    if (!deployRequest || !isOpen) return;
    const initAssess: ComplexityAssessment = {
      module_level: deployRequest.assessment?.module_level || '1_2',
      integration_level: deployRequest.assessment?.integration_level || 'none',
      sensitive_data: Boolean(deployRequest.assessment?.sensitive_data),
      user_scale: deployRequest.assessment?.user_scale || 'small',
      uptime_need: deployRequest.assessment?.uptime_need || 'standard',
    };
    setAssessment(initAssess);
    setReadyBackup(Boolean(deployRequest.ready_backup));
    setReadyMonitoring(Boolean(deployRequest.ready_monitoring));
    setReadySecurity(Boolean(deployRequest.ready_security));
    setReadyDocs(Boolean(deployRequest.ready_docs));

    const rec = computeComplexityRecommendation(initAssess);
    const tier = (
      deployRequest.quoted_tier ||
      deployRequest.requested_tier ||
      rec.recommendedTier
    ) as MaintenanceTier;
    const spec = getTierSpec(tier);
    setQuotedTier(tier);
    setSetupFee(String(deployRequest.setup_fee_idr || spec.default_setup_idr));
    setMonthlyPrice(String(deployRequest.monthly_price_idr || spec.default_monthly_idr));
    setThirdPartyEst(String(deployRequest.third_party_est_idr || 0));
    setIncludedHours(String(deployRequest.included_hours || spec.included_hours));
    setQuoteNote(deployRequest.staff_quote_note || '');
    setSelectedServerId(deployRequest.server_id || '');
    setAppUrl(deployRequest.domain ? `https://${deployRequest.domain.replace(/^https?:\/\//, '')}` : '');
    setStack('');
    setCurrentVersion('v1.0.0');
    setSslExpiresAt('');
    setDomainExpiresAt('');
    setIsRejectingMode(false);
    setRejectNote('');
  }, [deployRequest, isOpen]);

  if (!deployRequest) return null;

  const rec = computeComplexityRecommendation(assessment);
  const readinessCount =
    Number(readyBackup) + Number(readyMonitoring) + Number(readySecurity) + Number(readyDocs);
  const canEditQuote =
    deployRequest.status === 'requested' || deployRequest.status === 'quoted';
  const isApproved = deployRequest.status === 'approved';
  const invoicePaid =
    !deployRequest.invoice_ref || deployRequest.invoice_status === 'paid';
  const canActivate = isApproved && readinessCount === 4 && invoicePaid;

  const applyRecommendation = (nextAssess: ComplexityAssessment) => {
    setAssessment(nextAssess);
    if (canEditQuote) {
      const nextRec = computeComplexityRecommendation(nextAssess);
      setQuotedTier(nextRec.recommendedTier);
      setSetupFee(String(nextRec.spec.default_setup_idr));
      setMonthlyPrice(String(nextRec.spec.default_monthly_idr));
      setIncludedHours(String(nextRec.spec.included_hours));
    }
  };

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmitQuote(deployRequest.id, {
      assessment,
      ready_backup: readyBackup,
      ready_monitoring: readyMonitoring,
      ready_security: readySecurity,
      ready_docs: readyDocs,
      quoted_tier: quotedTier,
      setup_fee_idr: Math.max(0, Number(setupFee) || 0),
      monthly_price_idr: Math.max(0, Number(monthlyPrice) || 0),
      third_party_est_idr: Math.max(0, Number(thirdPartyEst) || 0),
      included_hours: Math.max(0, Number(includedHours) || 0),
      staff_quote_note: quoteNote,
    });
    onClose();
  };

  const handleActivateClick = async () => {
    await onActivate(deployRequest.id, {
      server_id: selectedServerId || undefined,
      app_url: appUrl || undefined,
      stack: stack || undefined,
      current_version: currentVersion || undefined,
      ssl_expires_at: sslExpiresAt || undefined,
      domain_expires_at: domainExpiresAt || undefined,
    });
    onClose();
  };

  const handleRejectConfirm = async () => {
    if (!rejectNote.trim()) return;
    await onReject(deployRequest.id, rejectNote.trim());
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Tinjau: ${deployRequest.app_name}`}
      description={`${deployRequest.org_name_snapshot} · Hosting ${
        deployRequest.hosting_type === 'client' ? 'Server Klien' : 'Dikelola GiLabs'
      }`}
      className="max-w-2xl"
    >
      <div className="space-y-4 text-xs">
        <div className="rounded-xl border border-border bg-surface-sunken/60 p-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <div className="text-muted-foreground">Domain</div>
            <div className="font-mono text-foreground truncate">{deployRequest.domain || '-'}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Target Tayang</div>
            <div className="text-foreground tabular-nums">
              {formatDateID(deployRequest.target_go_live_date)}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Kontak Darurat</div>
            <div className="text-foreground truncate">{deployRequest.emergency_contact || '-'}</div>
          </div>
          {(deployRequest.requested_tier || deployRequest.requested_spec) && (
            <div className="sm:col-span-3 pt-1 border-t border-border/50 text-foreground flex flex-wrap gap-3">
              {deployRequest.requested_tier && (
                <span>
                  Pilihan paket klien:{' '}
                  <strong>{getTierSpec(deployRequest.requested_tier).name}</strong>
                </span>
              )}
              {deployRequest.requested_spec && (
                <span>
                  Spek diminta: <strong>{deployRequest.requested_spec}</strong>
                </span>
              )}
            </div>
          )}
          {deployRequest.client_note && (
            <div className="sm:col-span-3 pt-1 border-t border-border/50 text-muted-foreground">
              Catatan klien: {deployRequest.client_note}
            </div>
          )}
        </div>

        {/* Gerbang Kesiapan Produksi */}
        <fieldset className="rounded-xl border border-border p-3 space-y-2">
          <legend className="px-1 text-xs font-semibold text-foreground">
            Kesiapan Produksi ({readinessCount}/4)
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              { label: 'Backup & uji restore', val: readyBackup, set: setReadyBackup },
              { label: 'Pemantauan uptime & error', val: readyMonitoring, set: setReadyMonitoring },
              { label: 'Baseline keamanan & SSL', val: readySecurity, set: setReadySecurity },
              { label: 'Dokumentasi & akses runbook', val: readyDocs, set: setReadyDocs },
            ].map((chk) => (
              <label key={chk.label} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={chk.val}
                  onChange={(e) => chk.set(e.target.checked)}
                  className="cursor-pointer"
                />
                <span className="text-foreground">{chk.label}</span>
              </label>
            ))}
          </div>
          {!canEditQuote && isApproved && (
            <div className="pt-1 flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                isLoading={isMutating}
                onClick={() =>
                  void onSaveReadiness(deployRequest.id, {
                    ready_backup: readyBackup,
                    ready_monitoring: readyMonitoring,
                    ready_security: readySecurity,
                    ready_docs: readyDocs,
                  })
                }
              >
                Simpan Checklist
              </Button>
            </div>
          )}
        </fieldset>

        {canEditQuote && (
          <form onSubmit={handleQuoteSubmit} className="space-y-3.5">
            <div className="rounded-xl border border-border bg-surface-raised p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-foreground">Skor Kompleksitas</span>
                <span className="text-xs font-medium text-info tabular-nums">
                  Skor {rec.score} · Saran: {rec.spec.name} ({formatIDR(rec.spec.default_monthly_idr)}/bln)
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="space-y-1">
                  <label htmlFor={modId} className="block text-muted-foreground">
                    Jumlah Modul
                  </label>
                  <select
                    id={modId}
                    value={assessment.module_level}
                    onChange={(e) =>
                      applyRecommendation({
                        ...assessment,
                        module_level: e.target.value as ComplexityAssessment['module_level'],
                      })
                    }
                    className="native-select w-full"
                  >
                    <option value="1_2">1-2 modul</option>
                    <option value="3_5">3-5 modul</option>
                    <option value="6_plus">6+ modul (ERP)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor={intId} className="block text-muted-foreground">
                    Integrasi
                  </label>
                  <select
                    id={intId}
                    value={assessment.integration_level}
                    onChange={(e) =>
                      applyRecommendation({
                        ...assessment,
                        integration_level: e.target
                          .value as ComplexityAssessment['integration_level'],
                      })
                    }
                    className="native-select w-full"
                  >
                    <option value="none">Tidak ada</option>
                    <option value="1_2">1-2 layanan</option>
                    <option value="3_plus">3+ layanan</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor={userId} className="block text-muted-foreground">
                    Skala Pengguna
                  </label>
                  <select
                    id={userId}
                    value={assessment.user_scale}
                    onChange={(e) =>
                      applyRecommendation({
                        ...assessment,
                        user_scale: e.target.value as ComplexityAssessment['user_scale'],
                      })
                    }
                    className="native-select w-full"
                  >
                    <option value="small">Kecil</option>
                    <option value="medium">Menengah</option>
                    <option value="large">Tinggi</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor={uptimeId} className="block text-muted-foreground">
                    Kebutuhan Uptime
                  </label>
                  <select
                    id={uptimeId}
                    value={assessment.uptime_need}
                    onChange={(e) =>
                      applyRecommendation({
                        ...assessment,
                        uptime_need: e.target.value as ComplexityAssessment['uptime_need'],
                      })
                    }
                    className="native-select w-full"
                  >
                    <option value="standard">Jam kerja</option>
                    <option value="extended">Harian</option>
                    <option value="high">Kritis</option>
                  </select>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={assessment.sensitive_data}
                  onChange={(e) =>
                    applyRecommendation({ ...assessment, sensitive_data: e.target.checked })
                  }
                  className="cursor-pointer"
                />
                <span>Menyimpan data sensitif atau transaksi keuangan</span>
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div className="space-y-1">
                <label htmlFor={tierId} className="block text-xs font-medium text-foreground">
                  Paket Tier
                </label>
                <select
                  id={tierId}
                  value={quotedTier}
                  onChange={(e) => {
                    const nextTier = e.target.value as MaintenanceTier;
                    const spec = getTierSpec(nextTier);
                    setQuotedTier(nextTier);
                    setSetupFee(String(spec.default_setup_idr));
                    setMonthlyPrice(String(spec.default_monthly_idr));
                    setIncludedHours(String(spec.included_hours));
                  }}
                  className="native-select w-full"
                >
                  {MAINTENANCE_TIER_CATALOG.map((t) => (
                    <option key={t.code} value={t.code}>
                      {t.tier_label} · {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor={setupId} className="block text-xs font-medium text-foreground">
                  Setup Sekali (Rp)
                </label>
                <NumericInput
                  id={setupId}
                  value={Number(setupFee) || 0}
                  onValueChange={(val) => setSetupFee(String(val))}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={monthlyId} className="block text-xs font-medium text-foreground">
                  {quotedTier === 'static' ? 'Tahunan (Rp)' : 'Bulanan (Rp)'}
                </label>
                <NumericInput
                  id={monthlyId}
                  value={Number(monthlyPrice) || 0}
                  onValueChange={(val) => setMonthlyPrice(String(val))}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={thirdId} className="block text-xs font-medium text-foreground">
                  Pihak Ketiga (Rp)
                </label>
                <NumericInput
                  id={thirdId}
                  value={Number(thirdPartyEst) || 0}
                  onValueChange={(val) => setThirdPartyEst(String(val))}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={hoursId} className="block text-xs font-medium text-foreground">
                  Jatah Jam
                </label>
                <Input
                  id={hoursId}
                  type="number"
                  min={0}
                  value={includedHours}
                  onChange={(e) => setIncludedHours(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor={quoteNoteId} className="block text-xs font-medium text-foreground">
                Catatan Penawaran
              </label>
              <textarea
                id={quoteNoteId}
                rows={2}
                value={quoteNote}
                onChange={(e) => setQuoteNote(e.target.value)}
                placeholder="Rincian biaya pihak ketiga atau batas jam penyesuaian..."
                className="w-full rounded-xl border border-border bg-surface-raised px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>

            {isRejectingMode && (
              <div className="rounded-xl border border-danger/40 bg-danger-subtle/30 p-3 space-y-2">
                <label className="block text-xs font-medium text-foreground">Alasan Penolakan</label>
                <Input
                  value={rejectNote}
                  onChange={(e) => setRejectNote(e.target.value)}
                  placeholder="Jelaskan alasan atau prasyarat yang belum terpenuhi..."
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setIsRejectingMode(false)}
                  >
                    Batal
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    isLoading={isMutating}
                    onClick={() => void handleRejectConfirm()}
                  >
                    Konfirmasi Tolak
                  </Button>
                </div>
              </div>
            )}

            {errorMessage && (
              <div role="alert" className="rounded-xl bg-danger-subtle px-3 py-2 text-xs text-destructive">
                {errorMessage}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
              {!isRejectingMode ? (
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => setIsRejectingMode(true)}
                >
                  Tolak
                </Button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <Button type="button" size="sm" variant="secondary" onClick={onClose}>
                  Batal
                </Button>
                <Button type="submit" size="sm" isLoading={isMutating}>
                  Kirim Penawaran
                </Button>
              </div>
            </div>
          </form>
        )}

        {isApproved && (
          <div className="space-y-3.5 pt-1">
            <div className="rounded-xl border border-border bg-surface-raised p-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-muted-foreground">Status Tagihan</div>
                <div className="font-semibold text-foreground">
                  {deployRequest.invoice_number_snapshot || 'Tanpa Tagihan'}
                </div>
              </div>
              <span
                className={
                  invoicePaid
                    ? 'px-2.5 py-0.5 rounded-full bg-success-subtle text-success font-semibold'
                    : 'px-2.5 py-0.5 rounded-full bg-warning-subtle text-warning font-semibold'
                }
              >
                {invoicePaid ? 'Lunas' : 'Menunggu Bayar'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label htmlFor={srvId} className="block text-xs font-medium text-foreground">
                  Target Node VPS
                </label>
                <select
                  id={srvId}
                  value={selectedServerId}
                  onChange={(e) => setSelectedServerId(e.target.value)}
                  className="native-select w-full"
                >
                  <option value="">Server Klien / Belum ditautkan</option>
                  {servers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.ip_address ? `(${s.ip_address})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor={urlId} className="block text-xs font-medium text-foreground">
                  URL Tayang
                </label>
                <Input
                  id={urlId}
                  value={appUrl}
                  onChange={(e) => setAppUrl(e.target.value)}
                  placeholder="https://app.perusahaan.id"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={stackId} className="block text-xs font-medium text-foreground">
                  Stack
                </label>
                <Input
                  id={stackId}
                  value={stack}
                  onChange={(e) => setStack(e.target.value)}
                  placeholder="Next.js · Go"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={verId} className="block text-xs font-medium text-foreground">
                  Versi Awal
                </label>
                <Input
                  id={verId}
                  value={currentVersion}
                  onChange={(e) => setCurrentVersion(e.target.value)}
                  placeholder="v1.0.0"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={sslId} className="block text-xs font-medium text-foreground">
                  Masa SSL Hingga
                </label>
                <Input
                  id={sslId}
                  type="date"
                  value={sslExpiresAt}
                  onChange={(e) => setSslExpiresAt(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={domId} className="block text-xs font-medium text-foreground">
                  Masa Domain Hingga
                </label>
                <Input
                  id={domId}
                  type="date"
                  value={domainExpiresAt}
                  onChange={(e) => setDomainExpiresAt(e.target.value)}
                />
              </div>
            </div>

            {!canActivate && (
              <p className="text-xs text-warning">
                Aktivasi hanya terbuka setelah checklist kesiapan 4/4 terpenuhi dan tagihan lunas.
              </p>
            )}

            {errorMessage && (
              <div role="alert" className="rounded-xl bg-danger-subtle px-3 py-2 text-xs text-destructive">
                {errorMessage}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
              <Button type="button" size="sm" variant="secondary" onClick={onClose}>
                Tutup
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!canActivate}
                isLoading={isMutating}
                onClick={() => void handleActivateClick()}
              >
                Aktifkan Live
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

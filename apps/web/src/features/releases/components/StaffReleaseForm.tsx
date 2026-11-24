import * as React from 'react';
import {
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Eye,
  Edit3,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Textarea } from '@/shared/ui/textarea';
import { Select } from '@/shared/ui/select';
import { FormField, FieldLabel, FieldError } from '@/shared/ui/form-field';
import { ReleaseDetail } from './ReleaseDetail';
import type {
  Release,
  ReleaseKind,
  CreateReleaseDTO,
  UpdateReleaseDTO,
} from '../types/releases.types';
import { createReleaseSchema, updateReleaseSchema } from '../schemas/releases.schema';

export interface StaffReleaseFormProps {
  initialData?: Release | null;
  isSaving?: boolean;
  onSubmit: (data: CreateReleaseDTO | UpdateReleaseDTO) => void;
  onCancel: () => void;
}

interface FormItem {
  id?: string;
  title_snapshot: string;
  kind: ReleaseKind;
  request_ref: string;
  note: string;
  sort_order: number;
}

const KIND_OPTIONS = [
  { value: 'feature', label: 'Fitur Baru' },
  { value: 'improvement', label: 'Peningkatan' },
  { value: 'bugfix', label: 'Perbaikan Bug' },
];

export const StaffReleaseForm: React.FC<StaffReleaseFormProps> = ({
  initialData,
  isSaving = false,
  onSubmit,
  onCancel,
}) => {
  const isPublished = initialData?.status === 'published';

  const [activeTab, setActiveTab] = React.useState<'edit' | 'preview'>('edit');
  const [title, setTitle] = React.useState(initialData?.title ?? '');
  const [summary, setSummary] = React.useState(initialData?.summary ?? '');
  const [periodStart, setPeriodStart] = React.useState(
    initialData?.period_start ? initialData.period_start.slice(0, 10) : ''
  );
  const [periodEnd, setPeriodEnd] = React.useState(
    initialData?.period_end ? initialData.period_end.slice(0, 10) : ''
  );

  const [items, setItems] = React.useState<FormItem[]>(() => {
    if (initialData?.items && initialData.items.length > 0) {
      return initialData.items.map((it, idx) => ({
        id: it.id,
        title_snapshot: it.title_snapshot,
        kind: it.kind,
        request_ref: it.request_ref ?? '',
        note: it.note ?? '',
        sort_order: it.sort_order || idx + 1,
      }));
    }
    return [
      {
        title_snapshot: '',
        kind: 'feature',
        request_ref: '',
        note: '',
        sort_order: 1,
      },
    ];
  });

  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [liveAnnouncement, setLiveAnnouncement] = React.useState('');

  const handleAddItem = () => {
    if (isPublished) return;
    setItems((prev) => [
      ...prev,
      {
        title_snapshot: '',
        kind: 'feature',
        request_ref: '',
        note: '',
        sort_order: prev.length + 1,
      },
    ]);
    setLiveAnnouncement(`Item baru ditambahkan ke posisi ${items.length + 1}.`);
  };

  const handleDeleteItem = (index: number) => {
    if (isPublished) return;
    const itemToDelete = items[index];
    setItems((prev) => prev.filter((_, i) => i !== index));
    setLiveAnnouncement(
      `Item "${itemToDelete.title_snapshot || `Item ${index + 1}`}" telah dihapus.`
    );
  };

  const handleMoveUp = (index: number) => {
    if (isPublished || index === 0) return;
    setItems((prev) => {
      const next = [...prev];
      const temp = next[index - 1];
      next[index - 1] = next[index];
      next[index] = temp;
      return next;
    });
    setLiveAnnouncement(
      `Item ${index + 1} dipindahkan ke atas, sekarang berada di posisi ${index} dari ${items.length}.`
    );
  };

  const handleMoveDown = (index: number) => {
    if (isPublished || index === items.length - 1) return;
    setItems((prev) => {
      const next = [...prev];
      const temp = next[index + 1];
      next[index + 1] = next[index];
      next[index] = temp;
      return next;
    });
    setLiveAnnouncement(
      `Item ${index + 1} dipindahkan ke bawah, sekarang berada di posisi ${index + 2} dari ${items.length}.`
    );
  };

  const handleItemChange = (index: number, field: keyof FormItem, value: string) => {
    setItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (isPublished) {
      // Validasi khusus rilis terbit (hanya summary dan note)
      const payload: UpdateReleaseDTO = {
        summary: summary.trim(),
        items: items.map((it) => ({
          id: it.id,
          note: it.note.trim(),
        })),
      };

      const result = updateReleaseSchema.safeParse(payload);
      if (!result.success) {
        const fieldErrors: Record<string, string> = {};
        result.error.issues.forEach((issue) => {
          fieldErrors[issue.path.join('.')] = issue.message;
        });
        setErrors(fieldErrors);
        return;
      }

      onSubmit(payload);
      return;
    }

    // Validasi pembuatan rilis atau draft baru
    const payload: CreateReleaseDTO = {
      title: title.trim(),
      summary: summary.trim(),
      period_start: periodStart.trim(),
      period_end: periodEnd.trim(),
      items: items.map((it, idx) => ({
        id: it.id,
        title_snapshot: it.title_snapshot.trim(),
        kind: it.kind,
        request_ref: it.request_ref.trim(),
        note: it.note.trim(),
        sort_order: idx + 1,
      })),
    };

    const result = createReleaseSchema.safeParse(payload);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        fieldErrors[issue.path.join('.')] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    onSubmit(payload);
  };

  // Objek simulasi untuk pratinjau sebelum terbit
  const previewRelease: Release = {
    id: initialData?.id ?? 'preview-id',
    org_id: initialData?.org_id ?? 'preview-org',
    title: title || 'Pratinjau Judul Catatan Rilis',
    summary: summary || 'Ringkasan rilis belum diisi.',
    period_start: periodStart || '2026-11-01',
    period_end: periodEnd || '2026-11-07',
    status: initialData?.status ?? 'draft',
    published_at: initialData?.published_at ?? new Date().toISOString(),
    created_by: initialData?.created_by ?? 'Staf Tim Rekayasa GiLabs',
    created_at: initialData?.created_at ?? new Date().toISOString(),
    updated_at: new Date().toISOString(),
    items: items.map((it, idx) => ({
      id: it.id ?? `item-${idx}`,
      release_id: initialData?.id ?? 'preview-id',
      org_id: initialData?.org_id ?? 'preview-org',
      request_ref: it.request_ref,
      title_snapshot: it.title_snapshot || `Item ${idx + 1}`,
      kind: it.kind,
      note: it.note,
      sort_order: idx + 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })),
  };

  return (
    <div className="space-y-6">
      {/* Screen reader announcement live region */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        data-testid="releases-live-region"
      >
        {liveAnnouncement}
      </div>

      {/* Mode Tabs: Edit vs Preview */}
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={activeTab === 'edit' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('edit')}
            className="cursor-pointer inline-flex items-center gap-1.5 min-h-[44px]"
          >
            <Edit3 className="w-4 h-4" aria-hidden="true" />
            <span>Formulir Rilis</span>
          </Button>

          <Button
            type="button"
            variant={activeTab === 'preview' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('preview')}
            className="cursor-pointer inline-flex items-center gap-1.5 min-h-[44px]"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>Pratinjau Klien</span>
          </Button>
        </div>

        {isPublished && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-warning-subtle text-warning text-xs font-medium">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Rilis Terbit (Field Terkunci)</span>
          </div>
        )}
      </div>

      {isPublished && activeTab === 'edit' && (
        <div className="p-4 rounded-lg bg-warning-subtle border border-warning/30 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-sm text-text">
            <p className="font-semibold mb-1">Kebijakan Rilis Terbit</p>
            <p className="text-text-muted leading-relaxed">
              Catatan rilis ini telah terbit secara resmi. Sesuai kontrak integritas audit, judul,
              rentang tanggal, serta penambahan/pengurangan item rilis telah dikunci. Anda hanya
              dapat menyunting Ringkasan Rilis dan Catatan Item.
            </p>
          </div>
        </div>
      )}

      {/* Tab 1: Formulir Sunting */}
      {activeTab === 'edit' ? (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <FormField isError={!!errors.title} isRequired={!isPublished}>
                <FieldLabel>Judul Catatan Rilis</FieldLabel>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={isPublished || isSaving}
                  placeholder="Contoh: Rilis Minggu 48 — Integrasi Pembayaran"
                />
                <FieldError>{errors.title}</FieldError>
              </FormField>
            </div>

            <FormField isError={!!errors.period_start} isRequired={!isPublished}>
              <FieldLabel>Tanggal Mulai Periode</FieldLabel>
              <Input
                type="date"
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                disabled={isPublished || isSaving}
              />
              <FieldError>{errors.period_start}</FieldError>
            </FormField>

            <FormField isError={!!errors.period_end} isRequired={!isPublished}>
              <FieldLabel>Tanggal Selesai Periode</FieldLabel>
              <Input
                type="date"
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                disabled={isPublished || isSaving}
              />
              <FieldError>{errors.period_end}</FieldError>
            </FormField>

            <div className="md:col-span-2">
              <FormField isError={!!errors.summary}>
                <FieldLabel>Ringkasan Eksekutif Rilis</FieldLabel>
                <Textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  disabled={isSaving}
                  placeholder="Tuliskan ringkasan singkat hasil pekerjaan atau dampak pembaruan bagi klien..."
                  rows={3}
                />
                <FieldError>{errors.summary}</FieldError>
              </FormField>
            </div>
          </div>

          {/* Dynamic Item List with Keyboard Reordering */}
          <div className="space-y-4 pt-4 border-t border-border">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-text">Daftar Item Rilis</h3>
                <p className="text-xs text-text-muted mt-0.5">
                  Urutkan item menggunakan tombol navigasi keyboard atau tombol naik/turun.
                </p>
              </div>

              {!isPublished && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleAddItem}
                  disabled={isSaving}
                  className="cursor-pointer inline-flex items-center gap-1.5 min-h-[44px]"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Tambah Item</span>
                </Button>
              )}
            </div>

            {items.length === 0 ? (
              <div className="text-center py-8 rounded border border-dashed border-border text-sm text-text-muted">
                Belum ada item rilis. Klik &quot;Tambah Item&quot; untuk menambahkan perubahan.
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item, index) => (
                  <div
                    key={item.id ?? `item-${index}`}
                    className="p-4 rounded-lg border border-border bg-surface-raised space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-surface border border-border text-xs font-semibold text-text-muted">
                          {index + 1}
                        </span>
                        <span className="text-xs font-medium text-text-muted uppercase tracking-wider">
                          Item #{index + 1}
                        </span>
                      </div>

                      {/* Accessible Movement & Delete Controls */}
                      <div className="flex items-center gap-1">
                        {!isPublished && (
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={index === 0 || isSaving}
                              onClick={() => handleMoveUp(index)}
                              aria-label={`Pindahkan item ${index + 1} ke atas`}
                              className="cursor-pointer h-8 w-8 p-0"
                            >
                              <ArrowUp className="w-4 h-4" aria-hidden="true" />
                            </Button>

                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={index === items.length - 1 || isSaving}
                              onClick={() => handleMoveDown(index)}
                              aria-label={`Pindahkan item ${index + 1} ke bawah`}
                              className="cursor-pointer h-8 w-8 p-0"
                            >
                              <ArrowDown className="w-4 h-4" aria-hidden="true" />
                            </Button>

                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={items.length <= 1 || isSaving}
                              onClick={() => handleDeleteItem(index)}
                              aria-label={`Hapus item ${index + 1}`}
                              className="cursor-pointer h-8 w-8 p-0 text-danger hover:bg-danger/10"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="md:col-span-2">
                        <FormField
                          isError={!!errors[`items.${index}.title_snapshot`]}
                          isRequired={!isPublished}
                        >
                          <FieldLabel>Judul Item</FieldLabel>
                          <Input
                            value={item.title_snapshot}
                            onChange={(e) =>
                              handleItemChange(index, 'title_snapshot', e.target.value)
                            }
                            disabled={isPublished || isSaving}
                            placeholder="Contoh: Penambahan Opsi Pembayaran QRIS"
                          />
                          <FieldError>{errors[`items.${index}.title_snapshot`]}</FieldError>
                        </FormField>
                      </div>

                      <div>
                        <FormField>
                          <FieldLabel>Jenis Item</FieldLabel>
                          <Select
                            value={item.kind}
                            options={KIND_OPTIONS}
                            onChange={(e) =>
                              handleItemChange(index, 'kind', e.target.value as ReleaseKind)
                            }
                            disabled={isPublished || isSaving}
                          />
                        </FormField>
                      </div>

                      <div className="md:col-span-1">
                        <FormField>
                          <FieldLabel>Ref Request (Opsional)</FieldLabel>
                          <Input
                            value={item.request_ref}
                            onChange={(e) =>
                              handleItemChange(index, 'request_ref', e.target.value)
                            }
                            disabled={isPublished || isSaving}
                            placeholder="Contoh: REQ-042"
                          />
                        </FormField>
                      </div>

                      <div className="md:col-span-2">
                        <FormField>
                          <FieldLabel>Catatan Teknis / Rilis</FieldLabel>
                          <Textarea
                            value={item.note}
                            onChange={(e) => handleItemChange(index, 'note', e.target.value)}
                            disabled={isSaving}
                            placeholder="Penjelasan perubahan, dependensi konfigurasi, atau dokumentasi..."
                            rows={2}
                          />
                        </FormField>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Form Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
              disabled={isSaving}
              className="cursor-pointer min-h-[44px]"
            >
              Batal
            </Button>

            <Button
              type="submit"
              variant="primary"
              disabled={isSaving}
              className="cursor-pointer min-h-[44px]"
            >
              {isSaving
                ? 'Menyimpan...'
                : isPublished
                  ? 'Simpan Perubahan Rilis'
                  : initialData
                    ? 'Simpan Draft'
                    : 'Buat Draft Rilis'}
            </Button>
          </div>
        </form>
      ) : (
        /* Tab 2: Pratinjau Klien Sebelum Terbit */
        <div className="p-6 rounded-lg border border-border bg-surface space-y-6">
          <div className="p-3 rounded bg-primary/10 border border-primary/20 text-primary text-xs font-medium">
            Pratinjau Klien: Tampilan di bawah ini adalah representasi persis dari apa yang akan
            dilihat oleh klien organisasi setelah rilis ini diterbitkan.
          </div>

          <ReleaseDetail release={previewRelease} onBack={() => setActiveTab('edit')} />
        </div>
      )}
    </div>
  );
};

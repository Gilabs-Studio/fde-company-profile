import type {
  RequestStatus,
  RequestPriority,
} from '../types/request.types';

export const STATUS_LABELS: Record<string, string> = {
  inbox: 'Inbox',
  planned: 'Terencana',
  active: 'Aktif',
  in_review: 'Dalam Review',
  done: 'Selesai',
  parked: 'Diparkir',
  cancelled: 'Dibatalkan',
};

export const KIND_LABELS: Record<string, string> = {
  feature: 'Fitur Baru',
  bug: 'Perbaikan Bug',
  improvement: 'Peningkatan',
  integration: 'Integrasi',
  question: 'Pertanyaan',
};

export const PRIORITY_LABELS: Record<string, string> = {
  low: 'Rendah',
  normal: 'Normal',
  high: 'Tinggi',
  urgent: 'Mendesak',
};

export function getStatusBadgeVariant(
  status: RequestStatus
): 'primary' | 'secondary' | 'success' | 'warning' | 'info' | 'danger' | 'neutral' {
  switch (status) {
    case 'inbox':
      return 'secondary';
    case 'planned':
      return 'neutral';
    case 'active':
      return 'primary';
    case 'in_review':
      return 'warning';
    case 'done':
      return 'success';
    case 'parked':
      return 'secondary';
    case 'cancelled':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function getPriorityBadgeVariant(
  priority: RequestPriority
): 'primary' | 'secondary' | 'success' | 'warning' | 'info' | 'danger' | 'neutral' {
  switch (priority) {
    case 'urgent':
      return 'danger';
    case 'high':
      return 'warning';
    case 'normal':
      return 'neutral';
    case 'low':
      return 'secondary';
    default:
      return 'neutral';
  }
}

export function formatRequestNumber(reqNumber: number): string {
  return `REQ-${String(reqNumber).padStart(3, '0')}`;
}

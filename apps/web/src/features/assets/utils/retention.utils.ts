import type { AssetCategory, AssetItem } from '../types/assets.types';

export function getCategoryLabel(category: AssetCategory | string): string {
  switch (category) {
    case 'source_code':
      return 'Source Code';
    case 'feature_proof':
      return 'Bukti Fitur';
    case 'client_reference':
      return 'Referensi';
    default:
      return category;
  }
}

export function getShortFileExt(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.tar.gz')) return '.tar.gz';
  const dot = filename.lastIndexOf('.');
  if (dot <= 0) return '';
  return filename.slice(dot);
}

export function getFilenameStem(filename: string): string {
  const ext = getShortFileExt(filename);
  if (!ext) return filename;
  return filename.slice(0, filename.length - ext.length);
}

export function getFileTypeBadge(asset: Pick<AssetItem, 'original_name' | 'mime_type'>): string {
  const ext = getShortFileExt(asset.original_name).replace('.', '').toUpperCase();
  if (ext) return ext;
  if (asset.mime_type.includes('webp')) return 'WEBP';
  if (asset.mime_type.includes('jpeg')) return 'JPG';
  if (asset.mime_type.includes('png')) return 'PNG';
  if (asset.mime_type.includes('zip')) return 'ZIP';
  if (asset.mime_type.includes('pdf')) return 'PDF';
  return 'FILE';
}

export function getMeterWidthClass(usedBytes: number, quotaBytes: number): string {
  if (quotaBytes <= 0 || usedBytes <= 0) return 'w-0';
  const ratio = usedBytes / quotaBytes;
  if (ratio >= 0.92) return 'w-full';
  if (ratio >= 0.8) return 'w-11/12';
  if (ratio >= 0.65) return 'w-3/4';
  if (ratio >= 0.5) return 'w-1/2';
  if (ratio >= 0.3) return 'w-1/3';
  if (ratio >= 0.15) return 'w-1/4';
  return 'w-1/12';
}

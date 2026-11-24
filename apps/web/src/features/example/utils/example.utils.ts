import type { ExampleItem } from '../types/example.types';

export function formatExampleItemSummary(item: ExampleItem): string {
  const date = new Date(item.created_at).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `${item.name} (${date})`;
}

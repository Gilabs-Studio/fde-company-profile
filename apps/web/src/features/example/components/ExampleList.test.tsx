import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ExampleList } from './ExampleList';
import type { ExampleItem } from '../types/example.types';

describe('ExampleList async state tests', () => {
  const dummyItems: ExampleItem[] = [
    {
      id: 'item-1',
      org_id: 'org-test',
      name: 'Item Pertama',
      description: 'Deskripsi item pertama',
      created_at: '2026-11-24T10:00:00Z',
      updated_at: '2026-11-24T10:00:00Z',
    },
  ];

  it('renders loading skeleton state', () => {
    render(
      <ExampleList
        isLoading={true}
        isError={false}
        onRetry={vi.fn()}
        onCreateNew={vi.fn()}
      />
    );
    expect(screen.getByTestId('example-loading')).toBeInTheDocument();
  });

  it('renders error state with retry button', () => {
    const onRetry = vi.fn();
    render(
      <ExampleList
        isLoading={false}
        isError={true}
        onRetry={onRetry}
        onCreateNew={vi.fn()}
      />
    );
    expect(screen.getByTestId('example-error')).toBeInTheDocument();
    const retryBtn = screen.getByRole('button', { name: /coba lagi/i });
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders empty state with CTA button', () => {
    const onCreateNew = vi.fn();
    render(
      <ExampleList
        items={[]}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onCreateNew={onCreateNew}
      />
    );
    expect(screen.getByTestId('example-empty')).toBeInTheDocument();
    const ctaBtn = screen.getByRole('button', { name: /buat item pertama/i });
    fireEvent.click(ctaBtn);
    expect(onCreateNew).toHaveBeenCalledTimes(1);
  });

  it('renders success state with item cards', () => {
    render(
      <ExampleList
        items={dummyItems}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onCreateNew={vi.fn()}
      />
    );
    expect(screen.getByTestId('example-success')).toBeInTheDocument();
    expect(screen.getByText(/Item Pertama \(/)).toBeInTheDocument();
    expect(screen.getByText('Deskripsi item pertama')).toBeInTheDocument();
  });
});

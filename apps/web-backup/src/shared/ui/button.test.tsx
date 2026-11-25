import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Button } from './button';

describe('Button component', () => {
  it('renders correctly with default props', () => {
    render(<Button>Klik Saya</Button>);
    const btn = screen.getByRole('button', { name: /klik saya/i });
    expect(btn).toBeInTheDocument();
    expect(btn).toHaveClass('cursor-pointer');
  });

  it('renders different variants and sizes', () => {
    const { rerender } = render(<Button variant="destructive" size="sm">Hapus</Button>);
    let btn = screen.getByRole('button', { name: /hapus/i });
    expect(btn).toHaveClass('bg-danger');

    rerender(<Button variant="outline" size="lg">Outline</Button>);
    btn = screen.getByRole('button', { name: /outline/i });
    expect(btn).toHaveClass('border-border');
  });

  it('handles click events when enabled', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Aksi</Button>);
    fireEvent.click(screen.getByRole('button', { name: /aksi/i }));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('does not trigger click when disabled', () => {
    const handleClick = vi.fn();
    render(<Button disabled onClick={handleClick}>Aksi Nonaktif</Button>);
    const btn = screen.getByRole('button', { name: /aksi nonaktif/i });
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(handleClick).not.toHaveBeenCalled();
  });
});

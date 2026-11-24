import * as React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LoginForm } from './LoginForm';

describe('LoginForm Component', () => {
  it('renders form inputs and submit button', () => {
    render(
      <MemoryRouter>
        <LoginForm onSubmit={vi.fn()} isLoading={false} />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/Alamat Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Kata Sandi/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Masuk/i })).toBeInTheDocument();
  });

  it('renders error message when provided', () => {
    render(
      <MemoryRouter>
        <LoginForm
          onSubmit={vi.fn()}
          isLoading={false}
          errorMessage="Email atau kata sandi tidak sesuai."
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Email atau kata sandi tidak sesuai.');
  });

  it('validates required fields on submit with empty inputs', async () => {
    const handleSubmit = vi.fn();
    render(
      <MemoryRouter>
        <LoginForm onSubmit={handleSubmit} isLoading={false} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Masuk/i }));

    await waitFor(() => {
      expect(screen.getByText(/Email wajib diisi\./i)).toBeInTheDocument();
      expect(screen.getByText(/Kata sandi wajib diisi\./i)).toBeInTheDocument();
    });
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('validates invalid email format', async () => {
    const handleSubmit = vi.fn();
    render(
      <MemoryRouter>
        <LoginForm onSubmit={handleSubmit} isLoading={false} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Alamat Email/i), {
      target: { value: 'not-an-email' },
    });
    fireEvent.change(screen.getByLabelText(/^Kata Sandi/i), {
      target: { value: 'SecretPassword123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Masuk/i }));

    await waitFor(() => {
      expect(screen.getByText(/Format alamat email tidak valid\./i)).toBeInTheDocument();
    });
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('calls onSubmit with valid credentials', async () => {
    const handleSubmit = vi.fn();
    render(
      <MemoryRouter>
        <LoginForm onSubmit={handleSubmit} isLoading={false} />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Alamat Email/i), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Kata Sandi/i), {
      target: { value: 'SecretPassword123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Masuk/i }));

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith({
        email: 'user@example.com',
        password: 'SecretPassword123',
      });
    });
  });

  it('toggles password visibility', () => {
    render(
      <MemoryRouter>
        <LoginForm onSubmit={vi.fn()} isLoading={false} />
      </MemoryRouter>
    );

    const passwordInput = screen.getByLabelText(/^Kata Sandi/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button', { name: /Tampilkan kata sandi/i });
    fireEvent.click(toggleBtn);

    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: /Sembunyikan kata sandi/i })).toBeInTheDocument();
  });
});

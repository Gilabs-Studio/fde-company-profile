// @vitest-environment jsdom
import * as React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { SignUpForm } from '../SignUpForm';
import { LoginForm } from '../LoginForm';
import { registerSchema, loginSchema } from '../../schemas/auth.schema';

vi.mock('@/i18n/routing', () => ({
  Link: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
});

describe('Auth WhatsApp Schemas & Forms', () => {
  it('mewajibkan nomor WhatsApp valid pada registerSchema', () => {
    expect(
      registerSchema.safeParse({
        email: 'klien@usaha.id',
        whatsapp: '0812-3456-7890',
        password: 'PasswordKuat123!',
      }).success
    ).toBe(true);

    expect(
      registerSchema.safeParse({
        email: 'klien@usaha.id',
        whatsapp: '',
        password: 'PasswordKuat123!',
      }).success
    ).toBe(false);

    expect(
      registerSchema.safeParse({
        email: 'klien@usaha.id',
        whatsapp: 'bukan-nomor',
        password: 'PasswordKuat123!',
      }).success
    ).toBe(false);
  });

  it('mendukung nomor WhatsApp opsional maupun terisi pada loginSchema', () => {
    expect(
      loginSchema.safeParse({
        email: 'klien@usaha.id',
        password: 'PasswordKuat123!',
      }).success
    ).toBe(true);

    expect(
      loginSchema.safeParse({
        email: 'klien@usaha.id',
        whatsapp: '+6281234567890',
        password: 'PasswordKuat123!',
      }).success
    ).toBe(true);

    expect(
      loginSchema.safeParse({
        email: 'klien@usaha.id',
        whatsapp: '123',
        password: 'PasswordKuat123!',
      }).success
    ).toBe(false);
  });

  it('merender input Nomor WhatsApp (type="tel", autoComplete="tel") pada SignUpForm dan mengirim payload lengkap', () => {
    const onSubmit = vi.fn();
    render(<SignUpForm onSubmit={onSubmit} isLoading={false} />);

    const waInput = screen.getByLabelText(/Nomor WhatsApp/i) as HTMLInputElement;
    expect(waInput.getAttribute('type')).toBe('tel');
    expect(waInput.getAttribute('autocomplete')).toBe('tel');

    fireEvent.change(screen.getByLabelText(/^Email/i), {
      target: { value: 'owner@tokokopi.id' },
    });
    fireEvent.change(waInput, {
      target: { value: '081234567890' },
    });
    fireEvent.change(screen.getByLabelText(/^Kata Sandi/i), {
      target: { value: 'KopiNusantara123!' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Daftar' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      email: 'owner@tokokopi.id',
      whatsapp: '081234567890',
      password: 'KopiNusantara123!',
    });
  });

  it('merender input Nomor WhatsApp pada LoginForm dan meneruskan nomor jika diisi', () => {
    const onSubmit = vi.fn();
    render(<LoginForm onSubmit={onSubmit} isLoading={false} />);

    const waInput = screen.getByLabelText(/Nomor WhatsApp/i) as HTMLInputElement;
    expect(waInput.getAttribute('type')).toBe('tel');

    fireEvent.change(screen.getByLabelText(/^Email/i), {
      target: { value: 'owner@tokokopi.id' },
    });
    fireEvent.change(waInput, {
      target: { value: '081399887766' },
    });
    fireEvent.change(screen.getByLabelText(/^Kata Sandi/i), {
      target: { value: 'KopiNusantara123!' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Masuk' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      email: 'owner@tokokopi.id',
      whatsapp: '081399887766',
      password: 'KopiNusantara123!',
    });
  });
});

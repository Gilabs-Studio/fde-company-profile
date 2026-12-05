// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { WhatsAppSupportFab } from '../WhatsAppSupportFab';

afterEach(() => {
  cleanup();
});

describe('WhatsAppSupportFab', () => {
  it('merender FAB lingkaran dengan ikon WhatsApp dan tooltip untuk konteks konsultasi', () => {
    render(<WhatsAppSupportFab context="consultation" />);
    const link = screen.getByRole('link', {
      name: /Tanya lewat WhatsApp \(\+62 813-6795-4062\)/i,
    }) as HTMLAnchorElement;
    expect(link.className).toContain('rounded-full');
    expect(link.className).toContain('h-12');
    expect(link.className).toContain('w-12');
    expect(link.className).toContain('sm:h-14');
    expect(link.className).toContain('sm:w-14');
    expect(link.querySelector('svg')).not.toBeNull();
    expect(link.href).toContain('https://wa.me/6281367954062?text=');
    expect(decodeURIComponent(link.href)).toContain('konsultasi proyek');
    expect(link.target).toBe('_blank');
    expect(link.rel).toContain('noopener');

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.textContent).toContain('Bingung isi konsultasi? Chat WhatsApp');
    expect(tooltip.textContent).toContain('+62 813-6795-4062');
    expect(link.getAttribute('aria-describedby')).toBe(tooltip.id);
  });

  it('merender tooltip dan pesan default konteks request', () => {
    render(<WhatsAppSupportFab context="request" />);
    const link = screen.getByRole('link', {
      name: /Tanya lewat WhatsApp \(\+62 813-6795-4062\)/i,
    }) as HTMLAnchorElement;
    expect(link.href).toContain('https://wa.me/6281367954062?text=');
    expect(decodeURIComponent(link.href)).toContain('request proyek');

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.textContent).toContain('Ada yang kurang jelas? Chat WhatsApp');
  });
});

import { describe, it, expect } from 'vitest';
import {
  formatRupiah,
  formatNumber,
  formatDate,
  formatDateTime,
  formatRelativeTime,
} from './index';

describe('formatRupiah', () => {
  it('memformat angka nol dengan benar', () => {
    expect(formatRupiah(0)).toBe('Rp0');
    expect(formatRupiah(0n)).toBe('Rp0');
  });

  it('memformat angka positif jutaan tanpa desimal', () => {
    expect(formatRupiah(7500000)).toBe('Rp7.500.000');
    expect(formatRupiah(15000000)).toBe('Rp15.000.000');
    expect(formatRupiah(30000000)).toBe('Rp30.000.000');
  });

  it('memformat angka negatif dengan awalan minus', () => {
    expect(formatRupiah(-50000)).toBe('-Rp50.000');
    expect(formatRupiah(-7500000)).toBe('-Rp7.500.000');
    expect(formatRupiah(-100000000n)).toBe('-Rp100.000.000');
  });

  it('mendukung BigInt untuk nilai transaksi skala besar', () => {
    expect(formatRupiah(30000000000n)).toBe('Rp30.000.000.000');
    expect(formatRupiah(1000000000000n)).toBe('Rp1.000.000.000.000');
  });
});

describe('formatNumber', () => {
  it('memformat angka dengan pemisah ribuan titik', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(1250)).toBe('1.250');
    expect(formatNumber(1234567)).toBe('1.234.567');
  });

  it('memformat desimal dengan koma sesuai kaidah id-ID', () => {
    expect(formatNumber(12.5)).toBe('12,5');
    expect(formatNumber(99.99)).toBe('99,99');
  });
});

describe('formatDate (Zona Asia/Jakarta)', () => {
  it('memformat tanggal standar dengan benar', () => {
    const formatted = formatDate('2026-11-24T05:00:00Z');
    expect(formatted).toMatch(/24\s+Nov\s+2026/);
  });

  it('menangani batas pergantian hari (day boundary) lintas zona UTC ke Jakarta', () => {
    // 2026-11-23 pukul 20:00 UTC = 2026-11-24 pukul 03:00 WIB
    const boundaryUtc1 = '2026-11-23T20:00:00Z';
    expect(formatDate(boundaryUtc1)).toMatch(/24\s+Nov\s+2026/);

    // Tepat pergantian hari: 2026-11-23 pukul 17:00 UTC = 2026-11-24 pukul 00:00 WIB
    const midnightUtc = '2026-11-23T17:00:00Z';
    expect(formatDate(midnightUtc)).toMatch(/24\s+Nov\s+2026/);

    // 1 detik sebelum pergantian hari: 2026-11-23 pukul 16:59:59 UTC = 2026-11-23 pukul 23:59:59 WIB
    const beforeMidnightUtc = '2026-11-23T16:59:59Z';
    expect(formatDate(beforeMidnightUtc)).toMatch(/23\s+Nov\s+2026/);
  });
});

describe('formatDateTime (Zona Asia/Jakarta)', () => {
  it('memformat tanggal, jam, menit, dan imbuhan WIB', () => {
    // 2026-11-24 pukul 04:47 UTC = 11:47 WIB
    const formatted = formatDateTime('2026-11-24T04:47:00Z');
    expect(formatted).toContain('24 Nov 2026');
    expect(formatted).toContain('11');
    expect(formatted).toContain('47');
    expect(formatted).toContain('WIB');
  });
});

describe('formatRelativeTime', () => {
  const baseTime = new Date('2026-11-24T12:00:00Z');

  it('memformat waktu lampau (baru saja, menit, jam, kemarin, hari)', () => {
    // 20 detik lalu
    expect(formatRelativeTime(new Date('2026-11-24T11:59:40Z'), baseTime)).toBe('baru saja');

    // 5 menit lalu
    expect(formatRelativeTime(new Date('2026-11-24T11:55:00Z'), baseTime)).toBe('5 menit yang lalu');

    // 3 jam lalu
    expect(formatRelativeTime(new Date('2026-11-24T09:00:00Z'), baseTime)).toBe('3 jam yang lalu');

    // 1 hari lalu (kemarin)
    expect(formatRelativeTime(new Date('2026-11-23T12:00:00Z'), baseTime)).toBe('kemarin');

    // 4 hari lalu
    expect(formatRelativeTime(new Date('2026-11-20T12:00:00Z'), baseTime)).toBe('4 hari yang lalu');

    // 2 minggu lalu
    expect(formatRelativeTime(new Date('2026-11-10T12:00:00Z'), baseTime)).toBe('2 minggu yang lalu');
  });

  it('memformat waktu mendatang (sebentar lagi, menit, besok, hari)', () => {
    // 30 detik mendatang
    expect(formatRelativeTime(new Date('2026-11-24T12:00:30Z'), baseTime)).toBe('sebentar lagi');

    // 15 menit mendatang
    expect(formatRelativeTime(new Date('2026-11-24T12:15:00Z'), baseTime)).toBe('dalam 15 menit');

    // 1 hari mendatang (besok)
    expect(formatRelativeTime(new Date('2026-11-25T12:00:00Z'), baseTime)).toBe('besok');

    // 3 hari mendatang
    expect(formatRelativeTime(new Date('2026-11-27T12:00:00Z'), baseTime)).toBe('dalam 3 hari');
  });
});

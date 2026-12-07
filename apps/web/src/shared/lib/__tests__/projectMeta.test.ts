import { describe, it, expect } from 'vitest';
import {
  getKindLabel,
  getPriorityMeta,
  getUIStyleLabel,
  isProjectCompleted,
  resolveProjectPalette,
} from '../projectMeta';

describe('projectMeta helpers', () => {
  it('resolves priority, style, and kind labels', () => {
    expect(getPriorityMeta('urgent').label).toBe('Mendesak');
    expect(getPriorityMeta('high').label).toBe('Tinggi');
    expect(getPriorityMeta('normal').label).toBe('Normal');
    expect(getPriorityMeta('low').label).toBe('Rendah');
    expect(getUIStyleLabel('clay')).toBe('Clay');
    expect(getUIStyleLabel('custom')).toBe('Kustom');
    expect(getKindLabel('integration')).toBe('Integrasi');
  });

  it('resolves preset and custom hex palettes cleanly', () => {
    const preset = resolveProjectPalette('emerald');
    expect(preset.dominant.label).toBe('Emerald');
    expect(preset.dominant.hex.startsWith(String.fromCharCode(35))).toBe(true);
    expect(preset.dominant.hex.length).toBe(7);
    expect(preset.secondary.hex.length).toBe(7);
    expect(preset.accent.hex.length).toBe(7);

    const hash = String.fromCharCode(35);
    const custom = resolveProjectPalette(`${hash}0f172a`, `${hash}1e293b`, `${hash}3b82f6`);
    expect(custom.dominant.hex).toBe(`${hash}0F172A`);
    expect(custom.secondary.hex).toBe(`${hash}1E293B`);
    expect(custom.accent.hex).toBe(`${hash}3B82F6`);
  });

  it('detects project completion when status is done or all roadmap items are done', () => {
    expect(isProjectCompleted('done', 0, 0)).toBe(true);
    expect(isProjectCompleted('active', 4, 4)).toBe(true);
    expect(isProjectCompleted('planned', 2, 4)).toBe(false);
    expect(isProjectCompleted('planned', 0, 0)).toBe(false);
  });
});

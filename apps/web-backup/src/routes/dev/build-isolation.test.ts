import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Build Isolation: /dev/ui dan UIGalleryPage', () => {
  it('memverifikasi bahwa rute /dev/ui tidak masuk ke build produksi', () => {
    const distDir = path.resolve(__dirname, '../../../dist');

    // Pastikan folder dist telah dibangun
    if (fs.existsSync(distDir)) {
      const files = fs.readdirSync(path.join(distDir, 'assets'));

      // 1. Tidak ada file chunk yang mengandung nama UIGalleryPage
      const galleryFiles = files.filter((f) => f.includes('UIGalleryPage'));
      expect(galleryFiles).toHaveLength(0);

      // 2. Baca seluruh file js di dist/assets, pastikan tidak ada kode sumber UIGalleryPage
      const jsFiles = files.filter((f) => f.endsWith('.js'));
      for (const file of jsFiles) {
        const content = fs.readFileSync(path.join(distDir, 'assets', file), 'utf-8');
        expect(content).not.toContain('Galeri Sistem Desain Semantik');
        expect(content).not.toContain('UIGalleryPage');
      }
    }
  });
});

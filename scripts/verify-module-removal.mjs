#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const moduleId = process.argv[2];
if (!moduleId) {
  console.error('❌ Penggunaan: node scripts/verify-module-removal.mjs <module_id>');
  console.error('   Contoh: node scripts/verify-module-removal.mjs example');
  process.exit(1);
}

const tempDir = path.join('/tmp', `gilabs-verify-removal-${moduleId}-${Date.now()}`);

console.log(`🧹 [verify-module-removal] Memverifikasi penghapusan modul '${moduleId}'...`);
console.log(`📁 [verify-module-removal] Menyalin repository ke direktori uji: ${tempDir}`);

try {
  // 1. Salin seluruh repo (abaikan folder berat seperti .git, pgdata, build artifacts)
  fs.mkdirSync(tempDir, { recursive: true });

  const ignoreList = new Set(['.git', 'dist', 'bin', 'pgdata', '.temp', 'tmp']);
  copyRecursive(rootDir, tempDir, ignoreList);

  // Link node_modules dari root dan apps/web agar tidak perlu reinstall
  const rootNodeModules = path.join(rootDir, 'node_modules');
  if (fs.existsSync(rootNodeModules)) {
    execSync(`cp -al "${rootNodeModules}" "${path.join(tempDir, 'node_modules')}"`, { stdio: 'ignore' });
  }
  const webNodeModules = path.join(rootDir, 'apps', 'web', 'node_modules');
  if (fs.existsSync(webNodeModules)) {
    fs.mkdirSync(path.join(tempDir, 'apps', 'web'), { recursive: true });
    execSync(`cp -al "${webNodeModules}" "${path.join(tempDir, 'apps', 'web', 'node_modules')}"`, { stdio: 'ignore' });
  }

  // 2. Hapus folder backend modul
  const backendModDir = path.join(tempDir, 'apps', 'api', 'internal', 'modules', moduleId);
  if (fs.existsSync(backendModDir)) {
    console.log(`🗑️ [verify-module-removal] Menghapus backend modul: apps/api/internal/modules/${moduleId}`);
    fs.rmSync(backendModDir, { recursive: true, force: true });
  }

  // 3. Hapus folder frontend fitur
  const frontendFeatureDir = path.join(tempDir, 'apps', 'web', 'src', 'features', moduleId);
  if (fs.existsSync(frontendFeatureDir)) {
    console.log(`🗑️ [verify-module-removal] Menghapus frontend fitur: apps/web/src/features/${moduleId}`);
    fs.rmSync(frontendFeatureDir, { recursive: true, force: true });
  }

  // 4. Hapus satu baris registrasi modul di apps/api/internal/modules/registry.go
  const backendRegistryFile = path.join(tempDir, 'apps', 'api', 'internal', 'modules', 'registry.go');
  if (fs.existsSync(backendRegistryFile)) {
    console.log(`✂️ [verify-module-removal] Menghapus baris registrasi di backend registry.go`);
    let content = fs.readFileSync(backendRegistryFile, 'utf-8');
    const lines = content.split('\n').filter((line) => {
      // Filter out import of module and Register(module.New())
      if (line.includes(`internal/modules/${moduleId}`)) return false;
      if (line.includes(`Register(${moduleId}.New())`)) return false;
      return true;
    });
    fs.writeFileSync(backendRegistryFile, lines.join('\n'), 'utf-8');
  }

  // 5. Hapus rute frontend terkait modul di router.tsx & HomePage.tsx jika ada
  const routerFile = path.join(tempDir, 'apps', 'web', 'src', 'app', 'router.tsx');
  if (fs.existsSync(routerFile)) {
    console.log(`✂️ [verify-module-removal] Menyesuaikan router frontend di router.tsx`);
    let content = fs.readFileSync(routerFile, 'utf-8');
    const lines = content.split('\n').filter((line) => {
      if (line.toLowerCase().includes(moduleId.toLowerCase())) return false;
      return true;
    });
    fs.writeFileSync(routerFile, lines.join('\n'), 'utf-8');
  }

  const capitalizedModule = moduleId.charAt(0).toUpperCase() + moduleId.slice(1);
  const routePageFile = path.join(tempDir, 'apps', 'web', 'src', 'routes', `${capitalizedModule}Page.tsx`);
  if (fs.existsSync(routePageFile)) {
    fs.rmSync(routePageFile, { force: true });
  }
  const routePageDir = path.join(tempDir, 'apps', 'web', 'src', 'routes', moduleId);
  if (fs.existsSync(routePageDir)) {
    fs.rmSync(routePageDir, { recursive: true, force: true });
  }

  const homePageFile = path.join(tempDir, 'apps', 'web', 'src', 'routes', 'HomePage.tsx');
  if (fs.existsSync(homePageFile) && moduleId === 'example') {
    let content = fs.readFileSync(homePageFile, 'utf-8');
    content = content.replace(/<Link to="\/example">[\s\S]*?<\/Link>/g, '');
    content = content.replace(/import\s*\{\s*Link\s*\}\s*from\s*['"]react-router-dom['"];?/g, '');
    fs.writeFileSync(homePageFile, content, 'utf-8');
  }

  // 6. Jalankan build dan test pada backend di direktori uji
  console.log('⚙️ [verify-module-removal] Menjalankan go test pada backend...');
  execSync('go test ./...', {
    cwd: path.join(tempDir, 'apps', 'api'),
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: 'postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable' },
  });

  // 7. Jalankan typecheck, test, dan build pada frontend di direktori uji
  console.log('⚙️ [verify-module-removal] Menjalankan typecheck & test pada frontend...');
  execSync('pnpm --filter web typecheck', {
    cwd: tempDir,
    stdio: 'inherit',
  });

  execSync('pnpm --filter web test:run', {
    cwd: tempDir,
    stdio: 'inherit',
  });

  console.log('⚙️ [verify-module-removal] Menjalankan production build pada frontend...');
  execSync('pnpm --filter web build', {
    cwd: tempDir,
    stdio: 'inherit',
  });

  console.log(`✅ [verify-module-removal] Verifikasi berhasil! Modul '${moduleId}' dapat dihapus bersih tanpa merusak build maupun tes aplikasi.`);
} catch (err) {
  console.error(`❌ [verify-module-removal] Gagal memverifikasi penghapusan modul '${moduleId}':`, err.message);
  process.exit(1);
} finally {
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch {
    // Ignore cleanup error
  }
}

function copyRecursive(src, dest, ignoreList) {
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    if (ignoreList.has(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      if (entry.name === 'node_modules') continue;
      fs.mkdirSync(destPath, { recursive: true });
      copyRecursive(srcPath, destPath, ignoreList);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

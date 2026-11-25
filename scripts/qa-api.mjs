#!/usr/bin/env node
import fs from 'fs';
import { spawn, execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const apiDir = path.join(rootDir, 'apps', 'api');

const DB_URL =
  process.env.DATABASE_URL ||
  'postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable';

const PORT = process.env.PORT || '8085';
const READY_URL = `http://127.0.0.1:${PORT}/api/v1/ready`;

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForReady(maxAttempts = 30) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(READY_URL);
      if (res.ok) {
        const body = await res.json();
        if (body.success && body.data?.status === 'ready') {
          return true;
        }
      }
    } catch {
      // Server not accepting connections yet
    }
    await sleep(500);
  }
  return false;
}

async function main() {
  console.log('🚀 [qa-api] Memulai pipeline pengujian API otomatis...');

  // 1. Jalankan migrasi database
  console.log('📦 [qa-api] Menjalankan migrasi database...');
  try {
    execSync(`go run cmd/server/main.go migrate --database-url="${DB_URL}"`, {
      cwd: apiDir,
      stdio: 'inherit',
      env: { ...process.env, DATABASE_URL: DB_URL },
    });
  } catch (err) {
    console.error('❌ [qa-api] Gagal menjalankan migrasi database:', err.message);
    process.exit(1);
  }

  // 1b. Seed akun staf QA lewat perintah CLI create-staff
  console.log('👤 [qa-api] Memastikan akun staf QA tersedia...');
  try {
    execSync(`echo "StaffPassword12345" | go run cmd/server/main.go create-staff --email="staff@gilabs.id" --name="QA Staff Admin" --database-url="${DB_URL}"`, {
      cwd: apiDir,
      stdio: 'pipe',
      env: { ...process.env, DATABASE_URL: DB_URL },
    });
  } catch (err) {
    console.warn('⚠️ [qa-api] Gagal seed akun staf QA:', err.message);
  }

  // 2. Jalankan server di background jika belum berjalan
  let serverProcess = null;
  const isAlreadyRunning = await waitForReady(2);

  if (!isAlreadyRunning) {
    console.log(`📡 [qa-api] Menjalankan server API pada port ${PORT}...`);
    serverProcess = spawn(
      'go',
      ['run', 'cmd/server/main.go', 'serve', `--port=${PORT}`, `--database-url=${DB_URL}`],
      {
        cwd: apiDir,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, PORT, DATABASE_URL: DB_URL },
      }
    );

    let serverLogs = '';
    serverProcess.stdout.on('data', (d) => {
      serverLogs += d.toString();
    });
    serverProcess.stderr.on('data', (d) => {
      serverLogs += d.toString();
    });

    const ready = await waitForReady(30);
    if (!ready) {
      console.error('❌ [qa-api] Server gagal siap dalam batas waktu 15 detik.');
      console.error('Server output:\n', serverLogs);
      if (serverProcess) serverProcess.kill('SIGTERM');
      process.exit(1);
    }
  } else {
    console.log('ℹ️ [qa-api] Server sudah berjalan pada port', PORT);
  }

  console.log('✅ [qa-api] Server API siap melayani trafik.');

  // 3. Jalankan suite pengujian Bruno
  console.log('🧪 [qa-api] Menjalankan koleksi Bruno CLI...');
  let brunoCmd = path.join(rootDir, 'node_modules', '.bin', 'bru');
  if (!fs.existsSync(brunoCmd)) {
    try {
      execSync('bru --version', { stdio: 'ignore' });
      brunoCmd = 'bru';
    } catch {
      brunoCmd = 'npx --yes @usebruno/cli';
    }
  }

  let exitCode = 0;
  try {
    const brunoDir = path.join(rootDir, 'tools', 'bruno');
    execSync(`${brunoCmd} run --env local -r`, {
      cwd: brunoDir,
      stdio: 'inherit',
    });
    console.log('🎉 [qa-api] Seluruh pengujian Bruno API LULUS!');
  } catch (err) {
    console.error('❌ [qa-api] Pengujian Bruno API GAGAL:', err.message);
    exitCode = 1;
  } finally {
    if (serverProcess) {
      console.log('🛑 [qa-api] Menghentikan proses server API...');
      serverProcess.kill('SIGTERM');
      await sleep(1000);
    }
  }

  process.exit(exitCode);
}

main().catch((err) => {
  console.error('Fatal error in qa-api:', err);
  process.exit(1);
});

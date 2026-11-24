#!/usr/bin/env node

import { spawn, execSync } from 'child_process';
import crypto from 'crypto';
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
const BASE_URL = `http://127.0.0.1:${PORT}/api/v1`;

function generateRandomPassword(length = 16) {
  const chars =
    'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*';
  let password = '';
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    password += chars[bytes[i] % chars.length];
  }
  return password;
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForReady(maxAttempts = 30) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(`${BASE_URL}/ready`);
      if (res.ok) {
        const body = await res.json();
        if (body.success && body.data?.status === 'ready') {
          return true;
        }
      }
    } catch {
      // Tunggu server menerima koneksi
    }
    await sleep(500);
  }
  return false;
}

async function main() {
  console.log('🌱 [seed-dev] Memulai proses seed data pengembangan GiLabs...');

  const staffEmail = 'staff@gilabs.id';
  const staffName = 'GiLabs Lead Admin';
  const staffPassword = generateRandomPassword(16);

  const orgName = 'PT Solusi Digital';
  const orgSlug = `solusi-${Date.now().toString().slice(-4)}`;

  const ownerEmail = `owner@${orgSlug}.id`;
  const ownerName = 'Budi Santoso (Owner)';
  const ownerPassword = generateRandomPassword(16);

  const memberEmail = `member@${orgSlug}.id`;
  const memberName = 'Dewi Lestari (Member)';
  const memberPassword = generateRandomPassword(16);

  // 1. Jalankan migrasi database
  console.log('📦 [seed-dev] Memastikan migrasi database telah berjalan...');
  try {
    execSync(`go run cmd/server/main.go migrate --database-url="${DB_URL}"`, {
      cwd: apiDir,
      stdio: 'pipe',
      env: { ...process.env, DATABASE_URL: DB_URL },
    });
  } catch (err) {
    console.error('❌ [seed-dev] Gagal menjalankan migrasi:', err.message);
    process.exit(1);
  }

  // 2. Buat akun staf admin lewat CLI
  console.log('👤 [seed-dev] Membuat akun Staf Admin via CLI backend...');
  try {
    execSync(
      `echo "${staffPassword}" | go run cmd/server/main.go create-staff --email="${staffEmail}" --name="${staffName}" --role="staff_admin" --database-url="${DB_URL}"`,
      {
        cwd: apiDir,
        stdio: 'pipe',
        env: { ...process.env, DATABASE_URL: DB_URL },
      }
    );
  } catch (err) {
    console.error('❌ [seed-dev] Gagal membuat staf via CLI:', err.message);
    process.exit(1);
  }

  // 3. Pastikan server API berjalan dan tangkap log mailer
  const inviteTokens = new Map(); // email -> token
  let serverProcess = null;
  const isAlreadyRunning = await waitForReady(2);

  if (!isAlreadyRunning) {
    console.log(`📡 [seed-dev] Menjalankan server API sementara di port ${PORT}...`);
    serverProcess = spawn(
      'go',
      ['run', 'cmd/server/main.go', 'serve', `--port=${PORT}`, `--database-url=${DB_URL}`],
      {
        cwd: apiDir,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, PORT, DATABASE_URL: DB_URL },
      }
    );

    const onData = (data) => {
      const text = data.toString();
      // Format log: ... to=xxx ... body="... token=xxx ..."
      const match = text.match(/to=([^\s]+).*?token=([a-zA-Z0-9_-]+)/);
      if (match) {
        const toEmail = match[1].replace(/["']/g, '');
        const token = match[2];
        inviteTokens.set(toEmail, token);
      }
    };

    serverProcess.stdout.on('data', onData);
    serverProcess.stderr.on('data', onData);

    const ready = await waitForReady(30);
    if (!ready) {
      console.error('❌ [seed-dev] Server gagal siap dalam 15 detik.');
      if (serverProcess) serverProcess.kill('SIGTERM');
      process.exit(1);
    }
  }

  async function waitForToken(email, timeoutMs = 10000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (inviteTokens.has(email)) {
        return inviteTokens.get(email);
      }
      await sleep(200);
    }
    throw new Error(`Batas waktu pengambilan token undangan untuk ${email} terlampaui.`);
  }

  try {
    // 4. Login sebagai Staf Admin via API
    console.log('🔑 [seed-dev] Melakukan login Staf Admin via API...');
    const staffLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
      },
      body: JSON.stringify({
        email: staffEmail,
        password: staffPassword,
      }),
    });
    const staffLoginData = await staffLoginRes.json();
    if (!staffLoginData.success) {
      throw new Error(`Login staf gagal: ${JSON.stringify(staffLoginData.error)}`);
    }
    const staffToken = staffLoginData.data.token;

    // 5. Buat Organisasi Klien via API Staf
    console.log(`🏢 [seed-dev] Membuat organisasi "${orgName}" via API Staf...`);
    const createOrgRes = await fetch(`${BASE_URL}/staff/orgs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({
        name: orgName,
        slug: orgSlug,
        active_slot_limit: 2,
      }),
    });
    const createOrgData = await createOrgRes.json();
    if (!createOrgData.success) {
      throw new Error(`Pembuatan org gagal: ${JSON.stringify(createOrgData.error)}`);
    }
    const orgID = createOrgData.data.id;

    // 6. Undang Pemilik Pertama via API Staf
    console.log(`✉️ [seed-dev] Mengundang pemilik pertama (${ownerEmail}) via API...`);
    const inviteOwnerRes = await fetch(`${BASE_URL}/staff/orgs/${orgID}/invites`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({
        email: ownerEmail,
      }),
    });
    const inviteOwnerData = await inviteOwnerRes.json();
    if (!inviteOwnerData.success) {
      throw new Error(`Undangan pemilik gagal: ${JSON.stringify(inviteOwnerData.error)}`);
    }

    const ownerInviteToken = await waitForToken(ownerEmail);

    // 7. Terima Undangan Pemilik via API
    console.log('🤝 [seed-dev] Menerima undangan Pemilik dan mengaktifkan akun...');
    const acceptOwnerRes = await fetch(`${BASE_URL}/auth/invites/${ownerInviteToken}/accept`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
      },
      body: JSON.stringify({
        name: ownerName,
        password: ownerPassword,
      }),
    });
    const acceptOwnerData = await acceptOwnerRes.json();
    if (!acceptOwnerData.success) {
      throw new Error(`Penerimaan undangan pemilik gagal: ${JSON.stringify(acceptOwnerData.error)}`);
    }

    // 8. Login sebagai Pemilik untuk Mengundang Member
    console.log('🔑 [seed-dev] Login sebagai Pemilik Klien...');
    const ownerLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
      },
      body: JSON.stringify({
        email: ownerEmail,
        password: ownerPassword,
      }),
    });
    const ownerLoginData = await ownerLoginRes.json();
    if (!ownerLoginData.success) {
      throw new Error(`Login pemilik gagal: ${JSON.stringify(ownerLoginData.error)}`);
    }
    const ownerToken = ownerLoginData.data.token;

    // 9. Undang Anggota Tim via API Team
    console.log(`✉️ [seed-dev] Mengundang anggota tim (${memberEmail}) via API...`);
    const inviteMemberRes = await fetch(`${BASE_URL}/team/invites`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        email: memberEmail,
        role: 'client_member',
      }),
    });
    const inviteMemberData = await inviteMemberRes.json();
    if (!inviteMemberData.success) {
      throw new Error(`Undangan anggota gagal: ${JSON.stringify(inviteMemberData.error)}`);
    }

    const memberInviteToken = await waitForToken(memberEmail);

    // 10. Terima Undangan Anggota Tim
    console.log('🤝 [seed-dev] Menerima undangan Anggota dan mengaktifkan akun...');
    const acceptMemberRes = await fetch(`${BASE_URL}/auth/invites/${memberInviteToken}/accept`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
      },
      body: JSON.stringify({
        name: memberName,
        password: memberPassword,
      }),
    });
    const acceptMemberData = await acceptMemberRes.json();
    if (!acceptMemberData.success) {
      throw new Error(`Penerimaan undangan anggota gagal: ${JSON.stringify(acceptMemberData.error)}`);
    }

    console.log('\n======================================================================');
    console.log('  GiLabs Portal - Kredensial Akun Pengembangan (Development Seed)');
    console.log('======================================================================');
    console.log('1. Staf Admin (Internal GiLabs):');
    console.log(`   Nama     : ${staffName}`);
    console.log(`   Email    : ${staffEmail}`);
    console.log(`   Password : ${staffPassword}`);
    console.log('   Peran    : staff_admin');
    console.log('\n2. Organisasi Klien:');
    console.log(`   Nama     : ${orgName}`);
    console.log(`   Slug     : ${orgSlug}`);
    console.log(`   ID       : ${orgID}`);
    console.log('\n3. Pemilik Organisasi (Client Owner):');
    console.log(`   Nama     : ${ownerName}`);
    console.log(`   Email    : ${ownerEmail}`);
    console.log(`   Password : ${ownerPassword}`);
    console.log('   Peran    : client_owner');
    console.log('\n4. Anggota Tim (Client Member):');
    console.log(`   Nama     : ${memberName}`);
    console.log(`   Email    : ${memberEmail}`);
    console.log(`   Password : ${memberPassword}`);
    console.log('   Peran    : client_member');
    console.log('======================================================================');
    console.log('CATATAN PENTING:');
    console.log('Sandi acak di atas dicetak SATU KALI ke terminal ini dan TIDAK disimpan');
    console.log('ke file maupun database dalam bentuk teks mentah.');
    console.log('======================================================================\n');
  } finally {
    if (serverProcess) {
      try {
        execSync(`fuser -k ${PORT}/tcp`, { stdio: 'ignore' });
      } catch {}
      await sleep(200);
    }
  }
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ [seed-dev] Fatal error:', err);
    try {
      execSync(`fuser -k ${PORT}/tcp`, { stdio: 'ignore' });
    } catch {}
    process.exit(1);
  });

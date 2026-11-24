#!/usr/bin/env node

/**
 * capture-prod-screenshots.mjs
 * Captures comprehensive visual evidence from the production stack at http://localhost
 */

import puppeteer from '../node_modules/.pnpm/puppeteer-core@25.18.1/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const evidenceDir = path.resolve(__dirname, '..', 'docs', 'qa', 'evidence', 'p6');

const BASE_URL = 'http://localhost';

async function main() {
  console.log('📸 [Screenshots] Menjalankan penangkapan bukti visual produksi...');

  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();

  // Helper for screenshot
  const capture = async (name, width = 1280, height = 800) => {
    await page.setViewport({ width, height });
    await new Promise((r) => setTimeout(r, 800));
    const filePath = path.join(evidenceDir, name);
    await page.screenshot({ path: filePath, fullPage: false });
    console.log(`   📸 Bukti disimpan: ${name} (${width}x${height})`);
  };

  try {
    // 1. Staff Login
    console.log('1. Membuka halaman login...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await capture('01_prod_login_desktop.png', 1280, 800);
    await capture('02_prod_login_mobile.png', 375, 812);

    // Login as staff
    await page.setViewport({ width: 1280, height: 800 });
    await page.type('input[type="email"]', 'staff@gilabs.id');
    await page.type('input[type="password"]', 'StaffPassword123!');
    await page.click('button[type="submit"]');

    await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
    await new Promise((r) => setTimeout(r, 1200));

    // 2. Staff Admin Console (Action Queue)
    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle2' });
    await capture('04_staff_admin_console_desktop.png', 1280, 800);
    await capture('05_staff_admin_console_mobile.png', 375, 812);

    // 3. Staff Clients List
    await page.goto(`${BASE_URL}/admin/clients`, { waitUntil: 'networkidle2' });
    await capture('06_staff_clients_list_desktop.png', 1280, 800);

    // 4. Staff Audit Logs
    await page.goto(`${BASE_URL}/admin/audit-logs`, { waitUntil: 'networkidle2' });
    await capture('07_staff_audit_logs_desktop.png', 1280, 800);

    // 5. Client Flow: Log out and log in with client account
    console.log('2. Membuka dashboard klien...');
    // We can clear cookies to logout
    const client = await page.target().createCDPSession();
    await client.send('Network.clearBrowserCookies');

    // Run e2e-regression-prod to ensure we know the latest client email/password or create one
    // Let's create a dedicated client owner for screenshot
    const res = await fetch(`${BASE_URL}/api/v1/staff/orgs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
        Authorization: 'Bearer dummy', // or we use staff session
      },
      body: JSON.stringify({ name: 'Org Visual Showcase', slug: `showcase-${Date.now()}` }),
    });

    // Alternatively, let's log in with the client created in e2e-regression
    // Let's login staff first to get token
    const sLogin = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'app' },
      body: JSON.stringify({ email: 'staff@gilabs.id', password: 'StaffPassword123!' }),
    }).then((r) => r.json());

    const staffToken = sLogin.data?.token;

    // Create client showcase org
    const orgRes = await fetch(`${BASE_URL}/api/v1/staff/orgs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({ name: 'Acme Corporation', slug: `acme-${Date.now()}`, active_slot_limit: 2 }),
    }).then((r) => r.json());
    const orgId = orgRes.data?.id;

    const clientEmail = `client.showcase.${Date.now()}@example.com`;
    await fetch(`${BASE_URL}/api/v1/staff/orgs/${orgId}/invites`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({ email: clientEmail }),
    });

    await new Promise((r) => setTimeout(r, 600));
    // Extract token
    const { execSync } = await import('child_process');
    const token = execSync(
      `docker logs gilabs_prod_api 2>&1 | grep "${clientEmail}" | grep -o 'token=[a-f0-9]*' | tail -1 | cut -d= -f2`,
      { encoding: 'utf8' }
    ).trim();

    await fetch(`${BASE_URL}/api/v1/auth/invites/${token}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'app' },
      body: JSON.stringify({ name: 'Alexander Budi', password: 'ClientShowcase123!' }),
    });

    // Seed request for Acme
    const clientLogin = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'app' },
      body: JSON.stringify({ email: clientEmail, password: 'ClientShowcase123!' }),
    }).then((r) => r.json());
    const clientToken = clientLogin.data?.token;

    // Create a request
    await fetch(`${BASE_URL}/api/v1/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
        Authorization: `Bearer ${clientToken}`,
      },
      body: JSON.stringify({
        title: 'Modern Dashboard Redesign with Realtime Metrics',
        description: 'Implementasikan dashboard baru dengan visualisasi TanStack query dan WebSockets.',
        kind: 'feature',
        priority: 'high',
      }),
    });

    // Create a release for Acme
    await fetch(`${BASE_URL}/api/v1/staff/orgs/${orgId}/releases`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({
        title: 'Rilis Sprint 48: Peningkatan Keamanan & Performa',
        summary: 'Pembaruan arsitektur sistem, pembersihan bundle chunk, dan peningkatan a11y.',
        period_start: '2026-11-17',
        period_end: '2026-11-24',
        items: [
          {
            title_snapshot: 'Modern Dashboard Redesign',
            kind: 'feature',
          },
        ],
      }),
    }).then((r) => r.json()).then(async (rel) => {
      if (rel.data?.id) {
        await fetch(`${BASE_URL}/api/v1/staff/releases/${rel.data.id}/publish`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'app', Authorization: `Bearer ${staffToken}` },
          body: JSON.stringify({}),
        });
      }
    });

    // Create an invoice for Acme
    await fetch(`${BASE_URL}/api/v1/staff/orgs/${orgId}/invoices`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({
        period_start: '2026-11-01T00:00:00Z',
        period_end: '2026-11-30T00:00:00Z',
        due_date: '2026-12-15T00:00:00Z',
        items: [
          {
            description: 'Dedicated Engineering Subscription (2 Slots)',
            qty: 1,
            unit_price: 15000000,
          },
        ],
      }),
    }).then((r) => r.json()).then(async (inv) => {
      if (inv.data?.id) {
        await fetch(`${BASE_URL}/api/v1/staff/invoices/${inv.data.id}/send`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'app', Authorization: `Bearer ${staffToken}` },
          body: JSON.stringify({}),
        });
      }
    });

    // Now log in client via UI
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await page.setViewport({ width: 1280, height: 800 });
    await page.type('input[type="email"]', clientEmail);
    await page.type('input[type="password"]', 'ClientShowcase123!');
    await page.click('button[type="submit"]');
    await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
    await new Promise((r) => setTimeout(r, 1200));

    // Client Dashboard
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle2' });
    await capture('08_client_dashboard_desktop.png', 1280, 800);
    await capture('09_client_dashboard_mobile.png', 375, 812);

    // Client Requests
    await page.goto(`${BASE_URL}/requests`, { waitUntil: 'networkidle2' });
    await capture('10_client_requests_desktop.png', 1280, 800);

    // Client Releases
    await page.goto(`${BASE_URL}/releases`, { waitUntil: 'networkidle2' });
    await capture('11_client_releases_desktop.png', 1280, 800);

    // Client Billing
    await page.goto(`${BASE_URL}/billing`, { waitUntil: 'networkidle2' });
    await capture('12_client_billing_desktop.png', 1280, 800);

    console.log('🎉 [Screenshots] Seluruh tangkapan layar bukti visual berhasil disimpan!');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('❌ [Screenshots] Gagal:', err);
  process.exit(1);
});

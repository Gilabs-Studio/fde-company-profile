#!/usr/bin/env node

/**
 * e2e-regression-prod.mjs
 * Full End-to-End Regression Test on Local Production Stack (http://localhost)
 * Tests complete lifecycle:
 * 1. Health & Readiness checks
 * 2. Staff Admin login
 * 3. Staff creates Org Alpha & Org Beta
 * 4. Staff invites Client Admin for Org Alpha & accepts invite
 * 5. Client Admin logs in, submits Backlog Request
 * 6. Staff reviews Action Queue and moves Request to in_progress
 * 7. Staff creates & publishes Release (Delivery)
 * 8. Staff creates & sends Invoice (Billing)
 * 9. Client uploads payment receipt (Billing)
 * 10. Staff confirms payment in Action Queue
 * 11. Staff audits logs
 * 12. Cross-Tenant IDOR validation (Org Beta user gets 404 on Org Alpha request and invoice)
 */

import assert from 'assert';
import { execSync } from 'child_process';

function extractInviteToken(email) {
  try {
    const output = execSync(
      `docker logs gilabs_prod_api 2>&1 | grep "${email}" | grep -o 'token=[a-f0-9]*' | tail -1 | cut -d= -f2`,
      { encoding: 'utf8' }
    ).trim();
    if (output) return output;
  } catch {}
  return null;
}

const BASE_URL = process.env.BASE_URL || 'http://localhost';
const API_URL = `${BASE_URL}/api/v1`;

class ClientSession {
  constructor(name) {
    this.name = name;
    this.cookie = '';
    this.token = '';
  }

  async request(method, path, body = null, headers = {}) {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    const reqHeaders = {
      'X-Requested-With': 'app',
      ...headers,
    };
    if (!isFormData) {
      reqHeaders['Content-Type'] = 'application/json';
    }
    if (this.cookie) {
      reqHeaders['Cookie'] = this.cookie;
    }
    if (this.token) {
      reqHeaders['Authorization'] = `Bearer ${this.token}`;
    }

    const res = await fetch(`${API_URL}${path}`, {
      method,
      headers: reqHeaders,
      body: isFormData ? body : (body ? JSON.stringify(body) : undefined),
    });

    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      const match = setCookie.match(/gilabs_session=([^;]+)/);
      if (match) {
        this.cookie = `gilabs_session=${match[1]}`;
      }
    }

    let json = null;
    const text = await res.text();
    try {
      json = JSON.parse(text);
    } catch {
      json = { raw: text };
    }

    return { status: res.status, ok: res.ok, body: json };
  }
}

async function run() {
  console.log('🚀 [E2E-PROD] Memulai Pengujian Regresi Lengkap pada Tumpukan Produksi:', BASE_URL);

  // 1. Health & Readiness
  console.log('1️⃣ Memeriksa kesehatan API...');
  const healthRes = await fetch(`${API_URL}/health`);
  assert.strictEqual(healthRes.status, 200, 'Health endpoint status must be 200');
  const healthJson = await healthRes.json();
  assert.strictEqual(healthJson.data?.status, 'ok', 'Health status must be ok');

  const readyRes = await fetch(`${API_URL}/ready`);
  assert.strictEqual(readyRes.status, 200, 'Ready endpoint status must be 200');
  const readyJson = await readyRes.json();
  assert.strictEqual(readyJson.data?.database, 'connected', 'DB status must be connected');
  console.log('   ✅ API & PostgreSQL terverifikasi SEHAT');

  // 2. Staff Admin Login
  console.log('2️⃣ Login Staf Administrator...');
  const staff = new ClientSession('Staff');
  const loginRes = await staff.request('POST', '/auth/login', {
    email: 'staff@gilabs.id',
    password: 'StaffPassword123!',
  });
  assert.strictEqual(loginRes.status, 200, 'Staff login should return 200');
  assert.strictEqual(loginRes.body.data?.user?.staff_role, 'staff_admin', 'User must be staff_admin');
  staff.token = loginRes.body.data?.token;
  console.log('   ✅ Staf berhasil login:', loginRes.body.data?.user?.email);

  // 3. Staff Creates Org Alpha & Org Beta
  console.log('3️⃣ Membuat Organisasi Klien (Org Alpha & Org Beta)...');
  const suffix = Date.now().toString().slice(-5);
  const alphaSlug = `alpha-${suffix}`;
  const betaSlug = `beta-${suffix}`;

  const orgAlphaRes = await staff.request('POST', '/staff/orgs', {
    name: `Org Alpha ${suffix}`,
    slug: alphaSlug,
    active_slot_limit: 2,
  });
  assert(orgAlphaRes.status === 200 || orgAlphaRes.status === 201, 'Org Alpha creation should succeed');
  const orgAlphaId = orgAlphaRes.body.data?.id;
  assert(orgAlphaId, 'Org Alpha must have ID');

  const orgBetaRes = await staff.request('POST', '/staff/orgs', {
    name: `Org Beta ${suffix}`,
    slug: betaSlug,
    active_slot_limit: 1,
  });
  assert(orgBetaRes.status === 200 || orgBetaRes.status === 201, 'Org Beta creation should succeed');
  const orgBetaId = orgBetaRes.body.data?.id;
  assert(orgBetaId, 'Org Beta must have ID');
  console.log(`   ✅ Organisasi dibuat: Alpha (${orgAlphaId}) & Beta (${orgBetaId})`);

  // 4. Invite & Onboard Client Owner for Org Alpha
  console.log('4️⃣ Mengundang dan Aktivasi Client Admin Org Alpha...');
  const alphaEmail = `client.alpha.${suffix}@example.com`;
  const inviteAlphaRes = await staff.request('POST', `/staff/orgs/${orgAlphaId}/invites`, {
    email: alphaEmail,
  });
  assert.strictEqual(inviteAlphaRes.status, 200, 'Invite creation should succeed');
  await new Promise((r) => setTimeout(r, 600));
  const inviteTokenAlpha = extractInviteToken(alphaEmail);
  assert(inviteTokenAlpha, 'Invite token must be extractable from notification log');

  // Accept invite
  const clientAlpha = new ClientSession('ClientAlpha');
  const acceptAlphaRes = await clientAlpha.request('POST', `/auth/invites/${inviteTokenAlpha}/accept`, {
    name: 'Budi Santoso (Alpha)',
    password: 'ClientAlphaPassword123!',
  });
  assert.strictEqual(acceptAlphaRes.status, 200, 'Accept invite should succeed');
  console.log('   ✅ Client Admin Org Alpha berhasil registrasi dan aktivasi');

  // Client Alpha login
  const loginAlphaRes = await clientAlpha.request('POST', '/auth/login', {
    email: alphaEmail,
    password: 'ClientAlphaPassword123!',
  });
  assert.strictEqual(loginAlphaRes.status, 200, 'Client Alpha login should succeed');
  clientAlpha.token = loginAlphaRes.body.data?.token;

  // Invite & Onboard Client Owner for Org Beta (for cross-tenant test)
  console.log('4b. Mengundang dan Aktivasi Client Admin Org Beta...');
  const betaEmail = `client.beta.${suffix}@example.com`;
  const inviteBetaRes = await staff.request('POST', `/staff/orgs/${orgBetaId}/invites`, {
    email: betaEmail,
  });
  assert.strictEqual(inviteBetaRes.status, 200, 'Invite creation should succeed');
  await new Promise((r) => setTimeout(r, 600));
  const inviteTokenBeta = extractInviteToken(betaEmail);
  assert(inviteTokenBeta, 'Invite token for Beta must be extractable from notification log');
  const clientBeta = new ClientSession('ClientBeta');
  await clientBeta.request('POST', `/auth/invites/${inviteTokenBeta}/accept`, {
    name: 'Siti Rahma (Beta)',
    password: 'ClientBetaPassword123!',
  });
  const loginBetaRes = await clientBeta.request('POST', '/auth/login', {
    email: betaEmail,
    password: 'ClientBetaPassword123!',
  });
  clientBeta.token = loginBetaRes.body.data?.token;
  console.log('   ✅ Client Admin Org Beta berhasil registrasi');

  // 5. Client Alpha Submits Request (Backlog)
  console.log('5️⃣ Client Alpha mengajukan Backlog Request...');
  const createReqRes = await clientAlpha.request('POST', '/requests', {
    title: 'Integrasi Single Sign-On SAML Enterprise',
    description: 'Mohon implementasikan modul SSO SAML 2.0 untuk integrasi dengan Okta perusahaan.',
    kind: 'feature',
    priority: 'high',
  });
  assert.strictEqual(createReqRes.status, 201, 'Request creation should return 201');
  const requestId = createReqRes.body.data?.id;
  assert(requestId, 'Request must have ID');
  assert.strictEqual(createReqRes.body.data?.status, 'inbox', 'Initial status must be inbox');
  console.log(`   ✅ Request dibuat: [${createReqRes.body.data?.tracking_number || requestId}] status: inbox`);

  // 6. Staff reviews Action Queue and moves Request to planned -> active
  console.log('6️⃣ Staf memproses Request di Antrean Tindakan (inbox -> planned -> active)...');
  const planRes = await staff.request('POST', `/staff/requests/${requestId}/transition`, {
    to_status: 'planned',
    notes: 'Permintaan disetujui staf dan dimasukkan ke rencana kerja',
  });
  assert.strictEqual(planRes.status, 200, 'Transition to planned should return 200');

  const transitionRes = await staff.request('POST', `/staff/requests/${requestId}/transition`, {
    to_status: 'active',
    notes: 'Permintaan mulai dikerjakan pada slot aktif berjalan',
  });
  assert.strictEqual(transitionRes.status, 200, 'Transition to active should return 200');
  assert.strictEqual(transitionRes.body.data?.status, 'active', 'Status must now be active');
  console.log('   ✅ Status Request berhasil ditransisikan ke planned lalu ke active');

  // 7. Staff creates & publishes Release (Delivery)
  console.log('7️⃣ Staf menerbitkan Rilis Baru (Delivery)...');
  const createRelRes = await staff.request('POST', `/staff/orgs/${orgAlphaId}/releases`, {
    title: 'Rilis Fitur Keamanan dan Autentikasi',
    summary: 'Rilis pembaruan mencakup integrasi modul autentikasi dan peningkatan performa.',
    period_start: '2026-11-17',
    period_end: '2026-11-24',
    items: [
      {
        title_snapshot: 'Integrasi SSO Enterprise',
        kind: 'feature',
        request_ref: requestId,
      },
    ],
  });
  assert.strictEqual(createRelRes.status, 201, 'Release creation should return 201');
  const releaseId = createRelRes.body.data?.id;
  assert(releaseId, 'Release must have ID');
  assert.strictEqual(createRelRes.body.data?.status, 'draft', 'Initial status must be draft');

  // Publish release
  const publishRelRes = await staff.request('POST', `/staff/releases/${releaseId}/publish`, {});
  assert.strictEqual(publishRelRes.status, 200, 'Publish release should return 200');
  assert.strictEqual(publishRelRes.body.data?.status, 'published', 'Release status must be published');
  console.log(`   ✅ Rilis berhasil dipublikasikan: [${publishRelRes.body.data?.title}] status: published`);

  // 8. Staff creates & sends Invoice (Billing)
  console.log('8️⃣ Staf menerbitkan Invoice Berlangganan (Billing)...');
  const createInvRes = await staff.request('POST', `/staff/orgs/${orgAlphaId}/invoices`, {
    period_start: '2026-11-01T00:00:00Z',
    period_end: '2026-11-30T00:00:00Z',
    due_date: '2026-12-15T00:00:00Z',
    items: [
      {
        description: 'Langganan Paket Rekayasa 1 Bulan (2 Slot Aktif)',
        qty: 1,
        unit_price: 15000000,
      },
    ],
  });
  assert.strictEqual(createInvRes.status, 201, 'Invoice creation should return 201');
  const invoiceId = createInvRes.body.data?.id;
  assert(invoiceId, 'Invoice must have ID');

  // Send invoice
  const sendInvRes = await staff.request('POST', `/staff/invoices/${invoiceId}/send`, {});
  assert.strictEqual(sendInvRes.status, 200, 'Invoice send should return 200');
  assert.strictEqual(sendInvRes.body.data?.status, 'sent', 'Invoice status must be sent');
  console.log(`   ✅ Invoice diterbitkan & dikirim: [${sendInvRes.body.data?.number}] status: sent`);

  // 9. Client uploads payment receipt
  console.log('9️⃣ Klien Alpha mengonfirmasi pembayaran dan unggah bukti...');
  const pngBytes = Buffer.from([
    0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
    0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4,
    0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41,
    0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
    0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00,
    0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE,
    0x42, 0x60, 0x82,
  ]);
  const formData = new FormData();
  formData.append('amount', '15000000');
  formData.append('proof', new Blob([pngBytes], { type: 'image/png' }), 'receipt.png');
  const payRes = await clientAlpha.request('POST', `/billing/invoices/${invoiceId}/payments`, formData);
  assert(payRes.status === 200 || payRes.status === 201, `Payment creation should succeed, got ${payRes.status}`);
  const paymentId = payRes.body.data?.id;
  assert(paymentId, 'Payment must have ID');
  console.log(`   ✅ Pembayaran tercatat: [${paymentId}] status: pending`);

  // 10. Staff confirms payment in Action Queue
  console.log('🔟 Staf meninjau dan menyetujui pembayaran di Antrean Tindakan...');
  const confirmPayRes = await staff.request('POST', `/staff/payments/${paymentId}/confirm`, {});
  assert.strictEqual(confirmPayRes.status, 200, 'Confirm payment should return 200');
  assert.strictEqual(confirmPayRes.body.data?.status, 'confirmed', 'Payment status must be confirmed');
  console.log('   ✅ Pembayaran berhasil dikonfirmasi oleh Staf (Lunas)');

  // 11. Staff audits logs
  console.log('1️⃣1️⃣ Memeriksa Catatan Audit Staf (Audit Logs)...');
  const auditRes = await staff.request('GET', '/staff/audit-logs');
  assert.strictEqual(auditRes.status, 200, 'Audit log check should return 200');
  assert(Array.isArray(auditRes.body.data), 'Audit logs data must be an array');
  assert(auditRes.body.data.length > 0, 'Audit logs must contain recorded events');
  console.log(`   ✅ Audit log mencatat ${auditRes.body.data.length} kejadian aktivitas`);

  // 12. Cross-Tenant IDOR Validation (Org Beta attempts to access Org Alpha data)
  console.log('1️⃣2️⃣ Uji Keamanan: Isolasi Tenant & Pencegahan IDOR (Org Beta -> Data Org Alpha)...');
  const betaAccessReqRes = await clientBeta.request('GET', `/requests/${requestId}`);
  assert.strictEqual(
    betaAccessReqRes.status,
    404,
    `Org Beta MUST receive 404 when querying Org Alpha request (received ${betaAccessReqRes.status})`
  );

  const betaAccessInvRes = await clientBeta.request('GET', `/billing/invoices/${invoiceId}`);
  assert.strictEqual(
    betaAccessInvRes.status,
    404,
    `Org Beta MUST receive 404 when querying Org Alpha invoice (received ${betaAccessInvRes.status})`
  );
  console.log('   ✅ Cross-tenant IDOR sweep TERBUKTI AMAN (mengembalikan 404 Not Found)');

  console.log('\n🎉 [E2E-PROD] SELURUH SKENARIO REGRESI PRODUKSI BERHASIL 100%!');
}

run().catch((err) => {
  console.error('❌ [E2E-PROD] Kegagalan:', err.message);
  process.exit(1);
});

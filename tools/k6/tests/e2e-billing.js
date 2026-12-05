import http from 'k6/http';
import { check } from 'k6';
import {
  getConfig,
  assertMutationAllowed,
  setupMultiRoleAuth,
  teardownMultiRoleAuth,
  registerClient,
  logoutUser,
  apiRequest,
  safeJson,
  serverErrors,
  networkErrors,
  appErrorRate,
  createHandleSummary,
} from '../lib/config.js';
import { createPngFile, dummyEmail, dummyWhatsapp, isoDateOffset, uniqueTag } from '../lib/fixtures.js';

const e2eVus = Math.max(1, Number(__ENV.E2E_VUS || 1));
const e2eIterations = Math.max(e2eVus, Number(__ENV.E2E_ITERATIONS || e2eVus));

export const options = {
  vus: e2eVus,
  iterations: e2eIterations,
  discardResponseBodies: false,
  thresholds: {
    http_server_errors_5xx: ['count==0'],
    http_network_errors: ['count==0'],
    app_error_rate: ['rate==0'],
  },
};

export function setup() {
  const cfg = getConfig();
  assertMutationAllowed(cfg.baseUrl);
  return {
    baseUrl: cfg.baseUrl,
    sessions: setupMultiRoleAuth(cfg.baseUrl),
  };
}

export default function (data) {
  const baseUrl = data.baseUrl;
  const staffAdminToken = data.sessions?.staffAdmin?.token || '';

  // 1. Public Plans & Xendit Webhook Token Guard
  const plansRes = apiRequest('GET', `${baseUrl}/api/v1/billing/plans`, null, {
    expectedStatuses: [200],
    label: 'GET /api/v1/billing/plans',
    validateEnvelope: true,
  });
  const plans = safeJson(plansRes)?.data || [];
  const firstPlan = Array.isArray(plans) && plans.length > 0 ? plans[0] : null;
  const planCode = firstPlan?.code || 'starter';
  const planId = firstPlan?.id || '';

  apiRequest(
    'POST',
    `${baseUrl}/api/v1/billing/webhooks/xendit`,
    { id: 'k6-webhook-check', status: 'PAID' },
    {
      omitCsrf: true,
      headers: { 'x-callback-token': 'invalid-k6-token' },
      expectedStatuses: [403],
      label: 'POST /api/v1/billing/webhooks/xendit (403 invalid token)',
    }
  );

  // 2. Register Client Owner
  const client = registerClient(baseUrl, {
    email: dummyEmail('k6-billing'),
    password: 'K6BillingPassword123',
    whatsapp: dummyWhatsapp(301),
    name: 'K6 Billing Client',
    orgName: `K6 Billing Org ${uniqueTag('bill')}`,
  });

  const clientToken = client.token;
  const orgId = client.org?.id || '';

  try {
    // Client Subscribe + Subscription + Invoices
    apiRequest(
      'POST',
      `${baseUrl}/api/v1/billing/subscribe`,
      { plan_code: planCode },
      { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/billing/subscribe', validateEnvelope: true }
    );
    apiRequest('GET', `${baseUrl}/api/v1/billing/subscription`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/billing/subscription',
      validateEnvelope: true,
    });
    apiRequest('GET', `${baseUrl}/api/v1/billing/invoices`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/billing/invoices',
      validateEnvelope: true,
    });

    if (staffAdminToken && orgId) {
      // 3. Staff Plans, Clients Overview, Analytics
      apiRequest('GET', `${baseUrl}/api/v1/staff/billing/plans`, null, {
        token: staffAdminToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/billing/plans',
        validateEnvelope: true,
      });

      if (planId && firstPlan?.description !== undefined) {
        apiRequest(
          'PATCH',
          `${baseUrl}/api/v1/staff/billing/plans/${planId}`,
          { description: firstPlan.description },
          { token: staffAdminToken, expectedStatuses: [200], label: 'PATCH /api/v1/staff/billing/plans/:id' }
        );
        apiRequest(
          'PATCH',
          `${baseUrl}/api/v1/staff/billing/plans?id=${encodeURIComponent(planId)}`,
          { description: firstPlan.description },
          { token: staffAdminToken, expectedStatuses: [200], label: 'PATCH /api/v1/staff/billing/plans' }
        );
      }

      apiRequest('GET', `${baseUrl}/api/v1/staff/billing/clients`, null, {
        token: staffAdminToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/billing/clients',
        validateEnvelope: true,
      });
      apiRequest('GET', `${baseUrl}/api/v1/staff/billing/analytics`, null, {
        token: staffAdminToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/billing/analytics',
        validateEnvelope: true,
      });

      // Subscription reject -> re-subscribe -> assign -> approve
      apiRequest(
        'POST',
        `${baseUrl}/api/v1/staff/orgs/${orgId}/subscription/reject`,
        { review_note: 'K6 test subscription rejection cycle' },
        { token: staffAdminToken, expectedStatuses: [200], label: 'POST /api/v1/staff/orgs/:id/subscription/reject' }
      );

      apiRequest(
        'POST',
        `${baseUrl}/api/v1/billing/subscribe`,
        { plan_code: planCode },
        { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/billing/subscribe (re-subscribe)' }
      );

      if (planId) {
        apiRequest(
          'PUT',
          `${baseUrl}/api/v1/staff/orgs/${orgId}/subscription`,
          { plan_id: planId, active_slots: 2 },
          { token: staffAdminToken, expectedStatuses: [200], label: 'PUT /api/v1/staff/orgs/:id/subscription' }
        );
      }

      apiRequest(
        'POST',
        `${baseUrl}/api/v1/staff/orgs/${orgId}/subscription/approve`,
        {},
        { token: staffAdminToken, expectedStatuses: [200], label: 'POST /api/v1/staff/orgs/:id/subscription/approve' }
      );

      // 4. Staff Invoice Lifecycle: Create (x3), Update (#1), Send (#1, #2), Void (#3), List
      const invPayload = {
        period_start: isoDateOffset(0),
        period_end: isoDateOffset(30),
        due_date: isoDateOffset(7),
        items: [{ description: 'K6 Subscription Period', qty: 1, unit_price: 500000 }],
      };

      const inv1Res = apiRequest(
        'POST',
        `${baseUrl}/api/v1/staff/orgs/${orgId}/invoices`,
        invPayload,
        { token: staffAdminToken, expectedStatuses: [201], label: 'POST /api/v1/staff/orgs/:id/invoices (#1)', validateEnvelope: true }
      );
      const inv1Id = safeJson(inv1Res)?.data?.id;

      const inv2Res = apiRequest(
        'POST',
        `${baseUrl}/api/v1/staff/orgs/${orgId}/invoices`,
        invPayload,
        { token: staffAdminToken, expectedStatuses: [201], label: 'POST /api/v1/staff/orgs/:id/invoices (#2)' }
      );
      const inv2Id = safeJson(inv2Res)?.data?.id;

      const inv3Res = apiRequest(
        'POST',
        `${baseUrl}/api/v1/staff/orgs/${orgId}/invoices`,
        invPayload,
        { token: staffAdminToken, expectedStatuses: [201], label: 'POST /api/v1/staff/orgs/:id/invoices (#3)' }
      );
      const inv3Id = safeJson(inv3Res)?.data?.id;

      apiRequest('GET', `${baseUrl}/api/v1/staff/orgs/${orgId}/invoices`, null, {
        token: staffAdminToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/orgs/:id/invoices',
        validateEnvelope: true,
      });

      if (inv1Id) {
        apiRequest(
          'PATCH',
          `${baseUrl}/api/v1/staff/invoices/${inv1Id}`,
          { items: [{ description: 'K6 Subscription Period Updated', qty: 1, unit_price: 550000 }] },
          { token: staffAdminToken, expectedStatuses: [200], label: 'PATCH /api/v1/staff/invoices/:id', validateEnvelope: true }
        );
        apiRequest('POST', `${baseUrl}/api/v1/staff/invoices/${inv1Id}/send`, {}, {
          token: staffAdminToken,
          expectedStatuses: [200],
          label: 'POST /api/v1/staff/invoices/:id/send (#1)',
        });
      }

      if (inv2Id) {
        apiRequest('POST', `${baseUrl}/api/v1/staff/invoices/${inv2Id}/send`, {}, {
          token: staffAdminToken,
          expectedStatuses: [200],
          label: 'POST /api/v1/staff/invoices/:id/send (#2)',
        });
      }

      if (inv3Id) {
        apiRequest('POST', `${baseUrl}/api/v1/staff/invoices/${inv3Id}/void`, {}, {
          token: staffAdminToken,
          expectedStatuses: [200],
          label: 'POST /api/v1/staff/invoices/:id/void',
        });
      }

      // 5. Client Invoice Detail, Xendit Checkout Check, Manual Proof Upload, Proof Download
      if (inv1Id) {
        apiRequest('GET', `${baseUrl}/api/v1/billing/invoices/${inv1Id}`, null, {
          token: clientToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/billing/invoices/:id',
          validateEnvelope: true,
        });

        // Xendit payment link (returns 200 if Xendit configured, or 503 XENDIT_NOT_CONFIGURED locally)
        const xRes = http.post(`${baseUrl}/api/v1/billing/invoices/${inv1Id}/xendit`, null, {
          headers: {
            Authorization: `Bearer ${clientToken}`,
            'X-Requested-With': 'app',
          },
          jar: new http.CookieJar(),
          responseType: 'text',
          tags: { name: 'POST /api/v1/billing/invoices/:id/xendit' },
        });
        const xJson = safeJson(xRes);
        const xOk =
          xRes.status === 200 ||
          xRes.status === 201 ||
          (xRes.status === 503 && xJson?.error?.code === 'XENDIT_NOT_CONFIGURED');
        if (xRes.status === 0) networkErrors.add(1);
        if (xRes.status >= 500 && !xOk) serverErrors.add(1);
        appErrorRate.add(xOk ? 0 : 1);
        check(xRes, {
          'POST /api/v1/billing/invoices/:id/xendit (200/201 or 503 XENDIT_NOT_CONFIGURED)': () => xOk,
        });

        const pay1Res = apiRequest(
          'POST',
          `${baseUrl}/api/v1/billing/invoices/${inv1Id}/payments`,
          { amount: '550000', proof: createPngFile('proof-confirm.png') },
          { token: clientToken, isMultipart: true, expectedStatuses: [201], label: 'POST /api/v1/billing/invoices/:id/payments (#1)', validateEnvelope: true }
        );
        const pay1Id = safeJson(pay1Res)?.data?.id;

        if (pay1Id) {
          apiRequest('GET', `${baseUrl}/api/v1/billing/payments/${pay1Id}/proof`, null, {
            token: clientToken,
            expectedStatuses: [200],
            label: 'GET /api/v1/billing/payments/:id/proof',
          });
        }

        // Staff Payments Queue + Confirm (#1)
        apiRequest('GET', `${baseUrl}/api/v1/staff/payments`, null, {
          token: staffAdminToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/staff/payments',
          validateEnvelope: true,
        });
        if (pay1Id) {
          apiRequest('POST', `${baseUrl}/api/v1/staff/payments/${pay1Id}/confirm`, {}, {
            token: staffAdminToken,
            expectedStatuses: [200],
            label: 'POST /api/v1/staff/payments/:id/confirm',
          });
        }
      }

      if (inv2Id) {
        const pay2Res = apiRequest(
          'POST',
          `${baseUrl}/api/v1/billing/invoices/${inv2Id}/payments`,
          { amount: '500000', proof: createPngFile('proof-reject.png') },
          { token: clientToken, isMultipart: true, expectedStatuses: [201], label: 'POST /api/v1/billing/invoices/:id/payments (#2)' }
        );
        const pay2Id = safeJson(pay2Res)?.data?.id;
        if (pay2Id) {
          apiRequest(
            'POST',
            `${baseUrl}/api/v1/staff/payments/${pay2Id}/reject`,
            { review_note: 'Bukti transfer tidak terbaca (k6 test)' },
            { token: staffAdminToken, expectedStatuses: [200], label: 'POST /api/v1/staff/payments/:id/reject' }
          );
        }
      }
    }
  } finally {
    logoutUser(baseUrl, clientToken);
  }
}

export function teardown(data) {
  if (data) {
    teardownMultiRoleAuth(data.baseUrl, data.sessions);
  }
}

export const handleSummary = createHandleSummary('e2e-billing');

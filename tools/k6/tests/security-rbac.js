import http from 'k6/http';
import {
  getConfig,
  assertMutationAllowed,
  setupMultiRoleAuth,
  teardownMultiRoleAuth,
  registerClient,
  loginUser,
  logoutUser,
  apiRequest,
  safeJson,
  createHandleSummary,
} from '../lib/config.js';
import { createPngFile, dummyEmail, dummyWhatsapp, uniqueTag } from '../lib/fixtures.js';

const securityVus = Math.max(1, Number(__ENV.SECURITY_VUS || 1));
const securityIterations = Math.max(securityVus, Number(__ENV.SECURITY_ITERATIONS || securityVus));

export const options = {
  vus: securityVus,
  iterations: securityIterations,
  discardResponseBodies: false,
  thresholds: {
    http_server_errors_5xx: ['count==0'],
    http_network_errors: ['count==0'],
    app_error_rate: ['rate==0'],
  },
};

export function setup() {
  const cfg = getConfig();
  const readOnly = __ENV.SECURITY_READ_ONLY === 'true';
  if (!readOnly) {
    assertMutationAllowed(cfg.baseUrl);
  }
  const sessions = setupMultiRoleAuth(cfg.baseUrl);

  let memberSession = null;
  if (__ENV.CLIENT_MEMBER_TOKEN) {
    memberSession = { token: __ENV.CLIENT_MEMBER_TOKEN, managedSession: false };
  } else if (__ENV.CLIENT_MEMBER_EMAIL && __ENV.CLIENT_MEMBER_PASSWORD) {
    const s = loginUser(cfg.baseUrl, __ENV.CLIENT_MEMBER_EMAIL, __ENV.CLIENT_MEMBER_PASSWORD);
    memberSession = { token: s.token, managedSession: true };
  }

  return {
    baseUrl: cfg.baseUrl,
    readOnly,
    testRateLimit: __ENV.TEST_RATE_LIMIT === 'true',
    sessions,
    memberSession,
  };
}

export default function (data) {
  const baseUrl = data.baseUrl;

  // 1. Unauthenticated 401 checks across every protected group
  const protectedGets = [
    '/api/v1/auth/me',
    '/api/v1/orgs/current',
    '/api/v1/team/members',
    '/api/v1/staff/orgs',
    '/api/v1/staff/team',
    '/api/v1/staff/audit-logs',
    '/api/v1/staff/feedbacks',
    '/api/v1/feedback/mine',
    '/api/v1/account/notifications',
    '/api/v1/notifications',
    '/api/v1/notifications/summary',
    '/api/v1/assets',
    '/api/v1/staff/assets',
    '/api/v1/requests',
    '/api/v1/consultations',
    '/api/v1/staff/requests',
    '/api/v1/billing/subscription',
    '/api/v1/billing/invoices',
    '/api/v1/staff/billing/plans',
    '/api/v1/maintenance/summary',
    '/api/v1/staff/maintenance/summary',
    '/api/v1/workspace/threads',
    '/api/v1/staff/workspace/orgs',
    '/api/v1/events/stream',
    '/api/v1/workspace/stream',
  ];

  for (const path of protectedGets) {
    apiRequest('GET', `${baseUrl}${path}`, null, {
      expectedStatuses: [401],
      label: `UNAUTH 401 GET ${path}`,
    });
  }

  // 2. CSRF Guard (400 without X-Requested-With: app)
  apiRequest(
    'POST',
    `${baseUrl}/api/v1/auth/login`,
    { email: 'nobody@example.com', password: 'WrongPassword123' },
    {
      omitCsrf: true,
      expectedStatuses: [400],
      label: 'CSRF 400 POST /api/v1/auth/login without X-Requested-With',
    }
  );
  apiRequest(
    'POST',
    `${baseUrl}/api/v1/feedback`,
    { category: 'saran', message: 'test csrf' },
    {
      omitCsrf: true,
      expectedStatuses: [400],
      label: 'CSRF 400 POST /api/v1/feedback without X-Requested-With',
    }
  );

  // 3. Xendit webhook callback token guard (exempt from X-Requested-With, invalid token -> 403)
  apiRequest(
    'POST',
    `${baseUrl}/api/v1/billing/webhooks/xendit`,
    { id: 'k6-evt-invalid', status: 'PAID' },
    {
      omitCsrf: true,
      headers: { 'x-callback-token': 'invalid-k6-callback-token' },
      expectedStatuses: [403],
      label: 'WEBHOOK 403 POST /api/v1/billing/webhooks/xendit invalid token',
    }
  );

  const staffAdminToken = data.sessions?.staffAdmin?.token || '';
  const staffEngToken = data.sessions?.staffEngineer?.token || '';
  const clientTokenFromEnv = data.sessions?.client?.token || '';

  // Staff role RBAC matrix (when staff tokens are provided)
  if (staffEngToken) {
    for (const path of [
      { method: 'POST', path: '/api/v1/staff/orgs', body: { name: 'Forbidden', slug: 'forbidden-org' } },
      { method: 'GET', path: '/api/v1/staff/team', body: null },
      { method: 'GET', path: '/api/v1/staff/feedbacks', body: null },
      { method: 'GET', path: '/api/v1/staff/billing/analytics', body: null },
    ]) {
      apiRequest(path.method, `${baseUrl}${path.path}`, path.body, {
        token: staffEngToken,
        expectedStatuses: [403],
        label: `RBAC staff_engineer 403 ${path.method} ${path.path}`,
      });
    }
  }

  if (staffAdminToken) {
    for (const path of [
      '/api/v1/staff/requests',
      '/api/v1/staff/maintenance/summary',
      '/api/v1/staff/assets',
      '/api/v1/staff/workspace/orgs',
    ]) {
      apiRequest('GET', `${baseUrl}${path}`, null, {
        token: staffAdminToken,
        expectedStatuses: [403],
        label: `RBAC staff_admin 403 GET ${path}`,
      });
    }
  }

  if (data.memberSession?.token) {
    for (const item of [
      { method: 'PATCH', path: '/api/v1/orgs/current', body: { name: 'Denied' } },
      { method: 'POST', path: '/api/v1/team/invites', body: { email: dummyEmail('denied'), role: 'client_member' } },
      { method: 'GET', path: '/api/v1/billing/subscription', body: null },
      { method: 'GET', path: '/api/v1/billing/invoices', body: null },
    ]) {
      apiRequest(item.method, `${baseUrl}${item.path}`, item.body, {
        token: data.memberSession.token,
        expectedStatuses: [403],
        label: `RBAC client_member 403 ${item.method} ${item.path}`,
      });
    }
  }

  if (clientTokenFromEnv) {
    for (const path of [
      '/api/v1/staff/orgs',
      '/api/v1/staff/team',
      '/api/v1/staff/requests',
      '/api/v1/staff/maintenance/summary',
      '/api/v1/staff/billing/clients',
    ]) {
      apiRequest('GET', `${baseUrl}${path}`, null, {
        token: clientTokenFromEnv,
        expectedStatuses: [403],
        label: `RBAC client 403 GET ${path}`,
      });
    }
  }

  // 4. Multi-Tenant IDOR 404 Matrix (registers Org A and Org B using @example.com)
  if (!data.readOnly) {
    const orgA = registerClient(baseUrl, {
      email: dummyEmail('k6-idor-a'),
      password: 'K6IdorPasswordA123',
      whatsapp: dummyWhatsapp(10),
      name: 'K6 IDOR Org A',
      orgName: `K6 IDOR A ${uniqueTag('a')}`,
    });
    const orgB = registerClient(baseUrl, {
      email: dummyEmail('k6-idor-b'),
      password: 'K6IdorPasswordB123',
      whatsapp: dummyWhatsapp(20),
      name: 'K6 IDOR Org B',
      orgName: `K6 IDOR B ${uniqueTag('b')}`,
    });

    try {
      // Client -> Staff 403 verification
      for (const path of [
        '/api/v1/staff/orgs',
        '/api/v1/staff/team',
        '/api/v1/staff/requests',
        '/api/v1/staff/maintenance/summary',
        '/api/v1/staff/billing/clients',
      ]) {
        apiRequest('GET', `${baseUrl}${path}`, null, {
          token: orgA.token,
          expectedStatuses: [403],
          label: `RBAC client_owner 403 GET ${path}`,
        });
      }

      // Create Org A resources
      const reqRes = apiRequest(
        'POST',
        `${baseUrl}/api/v1/requests`,
        {
          title: 'K6 IDOR Test Request',
          description: 'Request created in Org A solely for cross-tenant 404 isolation checks.',
          kind: 'feature',
          priority: 'normal',
        },
        { token: orgA.token, expectedStatuses: [201], label: 'IDOR setup POST /api/v1/requests', validateEnvelope: true }
      );
      const reqId = safeJson(reqRes)?.data?.id;

      const consultRes = apiRequest(
        'POST',
        `${baseUrl}/api/v1/consultations/draft`,
        {
          form_schema_version: 'v1',
          current_step: 'problem',
          discovery_answers: { business_problem: 'IDOR isolation check problem statement' },
        },
        { token: orgA.token, expectedStatuses: [201], label: 'IDOR setup POST /api/v1/consultations/draft', validateEnvelope: true }
      );
      const consultId = safeJson(consultRes)?.data?.id;

      const deployRes = apiRequest(
        'POST',
        `${baseUrl}/api/v1/maintenance/deploy-requests`,
        {
          app_name: 'K6 IDOR App',
          hosting_type: 'gilabs',
          requested_tier: 'basic',
        },
        { token: orgA.token, expectedStatuses: [201], label: 'IDOR setup POST /api/v1/maintenance/deploy-requests', validateEnvelope: true }
      );
      const deployId = safeJson(deployRes)?.data?.id;

      const assetRes = apiRequest(
        'POST',
        `${baseUrl}/api/v1/assets`,
        {
          category: 'client_reference',
          note: 'IDOR test asset',
          file: createPngFile('idor-test.png'),
        },
        {
          token: orgA.token,
          isMultipart: true,
          expectedStatuses: [201],
          label: 'IDOR setup POST /api/v1/assets',
          validateEnvelope: true,
        }
      );
      const assetId = safeJson(assetRes)?.data?.id;

      // Org B attempts to read/mutate Org A resources -> MUST be 404 (never 200 or 403)
      if (reqId) {
        apiRequest('GET', `${baseUrl}/api/v1/requests/${reqId}`, null, {
          token: orgB.token,
          expectedStatuses: [404],
          label: 'IDOR 404 GET /api/v1/requests/:id',
        });
        apiRequest(
          'PATCH',
          `${baseUrl}/api/v1/requests/${reqId}`,
          { title: 'Hacked' },
          {
            token: orgB.token,
            expectedStatuses: [404],
            label: 'IDOR 404 PATCH /api/v1/requests/:id',
          }
        );
      }

      if (consultId) {
        apiRequest('GET', `${baseUrl}/api/v1/consultations/${consultId}`, null, {
          token: orgB.token,
          expectedStatuses: [404],
          label: 'IDOR 404 GET /api/v1/consultations/:id',
        });
      }

      if (deployId) {
        apiRequest('POST', `${baseUrl}/api/v1/maintenance/deploy-requests/${deployId}/cancel`, {}, {
          token: orgB.token,
          expectedStatuses: [404],
          label: 'IDOR 404 POST /api/v1/maintenance/deploy-requests/:id/cancel',
        });
      }

      if (assetId) {
        apiRequest('GET', `${baseUrl}/api/v1/assets/${assetId}/content`, null, {
          token: orgB.token,
          expectedStatuses: [404],
          label: 'IDOR 404 GET /api/v1/assets/:id/content',
        });
      }

      // Cross-tenant invoice & app checks (when staff tokens exist)
      if (staffAdminToken && orgA.org?.id) {
        const invRes = apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/orgs/${orgA.org.id}/invoices`,
          {
            period_start: new Date().toISOString(),
            period_end: new Date(Date.now() + 30 * 86400000).toISOString(),
            due_date: new Date(Date.now() + 7 * 86400000).toISOString(),
            items: [{ description: 'IDOR test item', qty: 1, unit_price: 100000 }],
          },
          { token: staffAdminToken, expectedStatuses: [201], label: 'IDOR setup POST /api/v1/staff/orgs/:id/invoices' }
        );
        const invId = safeJson(invRes)?.data?.id;
        if (invId) {
          apiRequest('GET', `${baseUrl}/api/v1/billing/invoices/${invId}`, null, {
            token: orgB.token,
            expectedStatuses: [404],
            label: 'IDOR 404 GET /api/v1/billing/invoices/:id',
          });
        }
      }

      if (staffEngToken && orgA.org?.id) {
        const appRes = apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/maintenance/apps`,
          {
            org_id: orgA.org.id,
            name: 'K6 IDOR Managed App',
            hosting_type: 'gilabs',
            tier: 'basic',
          },
          { token: staffEngToken, expectedStatuses: [201], label: 'IDOR setup POST /api/v1/staff/maintenance/apps' }
        );
        const appId = safeJson(appRes)?.data?.id;
        if (appId) {
          apiRequest('GET', `${baseUrl}/api/v1/maintenance/apps/${appId}`, null, {
            token: orgB.token,
            expectedStatuses: [404],
            label: 'IDOR 404 GET /api/v1/maintenance/apps/:id',
          });
        }
      }
    } finally {
      logoutUser(baseUrl, orgA.token);
      logoutUser(baseUrl, orgB.token);
    }
  }

  // 5. Optional login rate limiter test (5 failed attempts -> 429)
  if (data.testRateLimit) {
    const rlEmail = dummyEmail('k6-ratelimit');
    for (let i = 1; i <= 5; i++) {
      apiRequest(
        'POST',
        `${baseUrl}/api/v1/auth/login`,
        { email: rlEmail, password: 'WrongPassword123' },
        { expectedStatuses: [401], label: `RATELIMIT attempt ${i} -> 401` }
      );
    }
    apiRequest(
      'POST',
      `${baseUrl}/api/v1/auth/login`,
      { email: rlEmail, password: 'WrongPassword123' },
      { expectedStatuses: [429], label: 'RATELIMIT attempt 6 -> 429' }
    );
  }
}

export function teardown(data) {
  if (!data) return;
  teardownMultiRoleAuth(data.baseUrl, data.sessions);
  if (data.memberSession?.managedSession && data.memberSession?.token) {
    logoutUser(data.baseUrl, data.memberSession.token);
  }
}

export const handleSummary = createHandleSummary('security-rbac');

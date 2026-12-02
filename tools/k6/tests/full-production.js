import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate } from 'k6/metrics';
import {
  getConfig,
  isLocalTarget,
  assertTargetAllowed,
  setupMultiRoleAuth,
  teardownMultiRoleAuth,
  registerClient,
  logoutUser,
  runPublicApiJourney,
  runAuthenticatedReadJourney,
  apiRequest,
  thinkTime,
  serverErrors,
  networkErrors,
  createHandleSummary,
} from '../lib/config.js';
import { dummyEmail, dummyWhatsapp, uniqueTag } from '../lib/fixtures.js';

const quickFull = __ENV.QUICK_FULL === 'true';
const peakVus = Math.max(2, Number(__ENV.PEAK_VUS || (quickFull ? 4 : 1000)));
const webVus = Math.max(2, Number(__ENV.WEB_VUS || (quickFull ? 2 : 500)));
const sseVus = Math.max(2, Number(__ENV.SSE_VUS || (quickFull ? 2 : 200)));
const webP95Ms = Number(__ENV.WEB_P95_MS || 2000);
const sseHoldMs = Number(__ENV.SSE_HOLD_MS || 1200);

export const sseConnected = new Counter('sse_streams_connected');
export const sseErrorRate = new Rate('sse_error_rate');

const WEB_PUBLIC_PAGES = [
  '/',
  '/pricing',
  '/login',
  '/signup',
  '/forgot-password',
  '/auth/invite',
  '/auth/reset-password',
  '/terms',
  '/privacy',
];

const WEB_PORTAL_PAGES = [
  '/dashboard',
  '/requests',
  '/requests/new',
  '/consultations/new',
  '/consultations/k6-sample-id',
  '/billing',
  '/checkout',
  '/apps',
  '/apps/k6-sample-id',
  '/workspace',
  '/assets',
  '/team',
  '/account',
  '/notifications',
  '/feedback',
  '/clients',
  '/clients/k6-sample-id',
  '/schedule',
  '/admin/developers',
  '/admin/activity-logs',
  '/admin/feedback',
];

function buildRamping(target, quickDuration = '4s') {
  if (quickFull) {
    return {
      executor: 'constant-vus',
      vus: target,
      duration: quickDuration,
    };
  }
  return {
    executor: 'ramping-vus',
    startVUs: 0,
    stages: [
      { duration: '45s', target: Math.max(2, Math.round(target * 0.25)) },
      { duration: '1m', target: target },
      { duration: '2m', target: target },
      { duration: '45s', target: 0 },
    ],
    gracefulRampDown: '15s',
  };
}

const scenarios = {
  public_api_load: {
    ...buildRamping(peakVus),
    exec: 'publicApiScenario',
  },
  security_probe: {
    executor: 'constant-vus',
    vus: quickFull ? 1 : 2,
    duration: quickFull ? '4s' : '1m',
    exec: 'securityProbeScenario',
  },
};

if (__ENV.SKIP_WEB !== 'true') {
  scenarios.web_ssr_load = {
    ...buildRamping(webVus),
    exec: 'webSsrScenario',
  };
}

if (__ENV.SKIP_SSE !== 'true') {
  scenarios.sse_concurrency = {
    ...buildRamping(sseVus),
    exec: 'sseScenario',
  };
}

const hasClientCreds = Boolean(__ENV.CLIENT_EMAIL || __ENV.CLIENT_TOKEN || __ENV.TEST_EMAIL || __ENV.TEST_TOKEN);
const hasStaffAdminCreds = Boolean(__ENV.STAFF_ADMIN_EMAIL || __ENV.STAFF_ADMIN_TOKEN);
const hasStaffEngCreds = Boolean(__ENV.STAFF_ENGINEER_EMAIL || __ENV.STAFF_ENGINEER_TOKEN);

// Locally we also auto-register a dummy client in setup() if none supplied so full-production tests authenticated paths too
if (hasClientCreds || __ENV.AUTO_REGISTER_CLIENT === 'true' || !(__ENV.BASE_URL && !isLocalTarget(__ENV.BASE_URL))) {
  scenarios.client_read_load = {
    ...buildRamping(Math.max(2, Math.round(peakVus * 0.5))),
    exec: 'clientReadScenario',
  };
}

if (hasStaffAdminCreds) {
  scenarios.staff_admin_read_load = {
    ...buildRamping(Math.max(2, Math.round(peakVus * 0.1))),
    exec: 'staffAdminReadScenario',
  };
}

if (hasStaffEngCreds) {
  scenarios.staff_engineer_read_load = {
    ...buildRamping(Math.max(2, Math.round(peakVus * 0.1))),
    exec: 'staffEngineerReadScenario',
  };
}

export const options = {
  scenarios,
  discardResponseBodies: true,
  thresholds: {
    http_server_errors_5xx: ['count==0'],
    http_network_errors: ['count==0'],
    app_error_rate: ['rate<0.01'],
    sse_error_rate: ['rate==0'],
    'http_req_duration{scenario:public_api_load}': ['p(95)<1500'],
    ...(scenarios.web_ssr_load ? { 'http_req_duration{scenario:web_ssr_load}': [`p(95)<${webP95Ms}`] } : {}),
  },
};

export function setup() {
  const cfg = getConfig();
  assertTargetAllowed(true, cfg.baseUrl);
  if (__ENV.SKIP_WEB !== 'true') {
    assertTargetAllowed(true, cfg.webBaseUrl);
  }

  const sessions = setupMultiRoleAuth(cfg.baseUrl);
  let autoRegistered = false;

  if (!sessions.client && (isLocalTarget(cfg.baseUrl) || __ENV.AUTO_REGISTER_CLIENT === 'true')) {
    const reg = registerClient(cfg.baseUrl, {
      email: dummyEmail('k6-full'),
      password: 'K6FullPassword12345',
      whatsapp: dummyWhatsapp(501),
      name: 'K6 Full Tester',
      orgName: `K6 Full Org ${uniqueTag('full')}`,
    });
    sessions.client = {
      token: reg.token,
      managedSession: true,
      role: 'client_owner',
      orgId: reg.org?.id || '',
    };
    autoRegistered = true;
  }

  return {
    baseUrl: cfg.baseUrl,
    webBaseUrl: cfg.webBaseUrl,
    sessions,
    autoRegistered,
  };
}

export function publicApiScenario(data) {
  runPublicApiJourney(data.baseUrl, false);
  thinkTime();
}

export function clientReadScenario(data) {
  const client = data.sessions?.client;
  if (!client?.token) {
    sleep(0.5);
    return;
  }
  runAuthenticatedReadJourney(data.baseUrl, client.token, client.role || 'client_owner', false);
  thinkTime();
}

export function staffAdminReadScenario(data) {
  const admin = data.sessions?.staffAdmin;
  if (!admin?.token) {
    sleep(0.5);
    return;
  }
  runAuthenticatedReadJourney(data.baseUrl, admin.token, 'staff_admin', false);
  thinkTime();
}

export function staffEngineerReadScenario(data) {
  const eng = data.sessions?.staffEngineer;
  if (!eng?.token) {
    sleep(0.5);
    return;
  }
  runAuthenticatedReadJourney(data.baseUrl, eng.token, 'staff_engineer', false);
  thinkTime();
}

export function webSsrScenario(data) {
  for (const page of WEB_PUBLIC_PAGES) {
    apiRequest('GET', `${data.webBaseUrl}${page}`, null, {
      expectedStatuses: [200],
      label: `WEB GET ${page}`,
    });
  }
  if (__ENV.INCLUDE_PORTAL_ROUTES !== 'false') {
    for (const page of WEB_PORTAL_PAGES) {
      const res = http.get(`${data.webBaseUrl}${page}`, {
        redirects: 0,
        jar: new http.CookieJar(),
        tags: { name: `WEB GET ${page}` },
      });
      const ok = res.status === 200 || res.status === 302 || res.status === 307 || res.status === 308;
      if (res.status >= 500) serverErrors.add(1);
      if (res.status === 0) networkErrors.add(1);
      check(res, { [`WEB GET ${page}: 200 or redirect`]: () => ok });
    }
  }
  thinkTime();
}

function probeSse(url, token, label) {
  if (!token) {
    const res = http.get(url, {
      headers: { Accept: 'text/event-stream' },
      jar: new http.CookieJar(),
      tags: { name: `${label} (unauth)` },
    });
    const ok = res.status === 401;
    if (res.status >= 500) serverErrors.add(1);
    if (res.status === 0) networkErrors.add(1);
    sseErrorRate.add(ok ? 0 : 1);
    check(res, { [`${label} unauth -> 401`]: () => ok });
    return;
  }

  const res = http.get(url, {
    headers: { Accept: 'text/event-stream', Authorization: `Bearer ${token}` },
    jar: new http.CookieJar(),
    timeout: `${sseHoldMs}ms`,
    tags: { name: label },
  });
  const ok = (res.status === 200 || (res.error_code === 1050 && (res.status === 0 || res.status === 200))) && res.status < 400;
  if (res.status >= 500) serverErrors.add(1);
  if (res.status === 0 && res.error_code !== 1050) networkErrors.add(1);
  if (ok) sseConnected.add(1);
  sseErrorRate.add(ok ? 0 : 1);
  check(res, { [`${label}: stream ok`]: () => ok });
}

export function sseScenario(data) {
  const clientToken = data.sessions?.client?.token || '';
  const orgId = data.sessions?.client?.orgId || '';
  const staffAdminToken = data.sessions?.staffAdmin?.token || '';
  const staffEngToken = data.sessions?.staffEngineer?.token || '';

  probeSse(`${data.baseUrl}/api/v1/events/stream`, clientToken, 'SSE /api/v1/events/stream');
  probeSse(`${data.baseUrl}/api/v1/workspace/stream`, clientToken, 'SSE /api/v1/workspace/stream');
  probeSse(`${data.baseUrl}/api/v1/staff/events/stream`, staffAdminToken || staffEngToken, 'SSE /api/v1/staff/events/stream');
  probeSse(
    staffEngToken && orgId
      ? `${data.baseUrl}/api/v1/staff/workspace/stream?org_id=${encodeURIComponent(orgId)}`
      : `${data.baseUrl}/api/v1/staff/workspace/stream?org_id=missing`,
    staffEngToken && orgId ? staffEngToken : '',
    'SSE /api/v1/staff/workspace/stream'
  );
  sleep(0.2);
}

export function securityProbeScenario(data) {
  // Strictly read-only / non-mutating security checks safe even in production
  for (const path of ['/api/v1/auth/me', '/api/v1/staff/orgs', '/api/v1/requests', '/api/v1/billing/subscription']) {
    apiRequest('GET', `${data.baseUrl}${path}`, null, {
      expectedStatuses: [401],
      label: `SEC 401 GET ${path}`,
    });
  }
  apiRequest(
    'POST',
    `${data.baseUrl}/api/v1/feedback`,
    { category: 'saran', message: 'csrf probe' },
    { omitCsrf: true, expectedStatuses: [400], label: 'SEC 400 CSRF guard' }
  );
  apiRequest(
    'POST',
    `${data.baseUrl}/api/v1/billing/webhooks/xendit`,
    { id: 'k6-sec-probe', status: 'PAID' },
    {
      omitCsrf: true,
      headers: { 'x-callback-token': 'invalid-k6-sec-token' },
      expectedStatuses: [403],
      label: 'SEC 403 webhook token guard',
    }
  );
  sleep(0.5);
}

export function teardown(data) {
  if (!data) return;
  teardownMultiRoleAuth(data.baseUrl, data.sessions);
  if (data.autoRegistered && data.sessions?.client?.token) {
    logoutUser(data.baseUrl, data.sessions.client.token);
  }
}

export const handleSummary = createHandleSummary('full-production');

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate } from 'k6/metrics';

export const serverErrors = new Counter('http_server_errors_5xx');
export const networkErrors = new Counter('http_network_errors');
export const rateLimited = new Counter('http_rate_limited_429');
export const clientErrors = new Counter('http_client_errors_4xx');
export const appErrorRate = new Rate('app_error_rate');

export function getConfig() {
  const baseUrl = (__ENV.BASE_URL || 'http://127.0.0.1:8085').replace(/\/+$/, '');
  const webBaseUrl = (__ENV.WEB_BASE_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
  const role = (__ENV.TEST_ROLE || 'client_owner').trim();
  const thinkMin = Number(__ENV.THINK_TIME_MIN || 0.5);
  const thinkMax = Number(__ENV.THINK_TIME_MAX || 1.5);

  return {
    baseUrl,
    webBaseUrl,
    allowProdLoad: __ENV.ALLOW_PROD_LOAD === 'true',
    allowProdMutation: __ENV.ALLOW_PROD_MUTATION === 'true',

    // Generic / single-role fallback credentials
    email: (__ENV.TEST_EMAIL || '').trim(),
    password: __ENV.TEST_PASSWORD || '',
    token: (__ENV.TEST_TOKEN || '').trim(),
    role,

    // Multi-role credentials
    clientEmail: (__ENV.CLIENT_EMAIL || __ENV.TEST_EMAIL || '').trim(),
    clientPassword: __ENV.CLIENT_PASSWORD || __ENV.TEST_PASSWORD || '',
    clientToken: (__ENV.CLIENT_TOKEN || __ENV.TEST_TOKEN || '').trim(),

    staffAdminEmail: (__ENV.STAFF_ADMIN_EMAIL || '').trim(),
    staffAdminPassword: __ENV.STAFF_ADMIN_PASSWORD || '',
    staffAdminToken: (__ENV.STAFF_ADMIN_TOKEN || '').trim(),

    staffEngineerEmail: (__ENV.STAFF_ENGINEER_EMAIL || '').trim(),
    staffEngineerPassword: __ENV.STAFF_ENGINEER_PASSWORD || '',
    staffEngineerToken: (__ENV.STAFF_ENGINEER_TOKEN || '').trim(),

    thinkMin: Number.isFinite(thinkMin) ? thinkMin : 0.5,
    thinkMax: Number.isFinite(thinkMax) ? thinkMax : 1.5,
    summaryOut: (__ENV.SUMMARY_OUT || '').trim(),
  };
}

export function isLocalTarget(targetUrl) {
  return /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?(\/|$)/i.test(targetUrl);
}

/**
 * Safety guard to prevent accidental high-load runs against live production.
 */
export function assertTargetAllowed(isHeavyTest, targetUrl) {
  if (!isHeavyTest) {
    return;
  }
  const allowProd = __ENV.ALLOW_PROD_LOAD === 'true';
  if (!isLocalTarget(targetUrl) && !allowProd) {
    throw new Error(
      `[SAFETY GUARD] Heavy test blocked for non-local target "${targetUrl}". ` +
        'Set -e ALLOW_PROD_LOAD=true if you intentionally want to load-test staging/production.'
    );
  }
}

/**
 * Safety guard to prevent stateful mutation E2E tests against live production unless explicitly allowed.
 */
export function assertMutationAllowed(targetUrl) {
  const allowProdMutation = __ENV.ALLOW_PROD_MUTATION === 'true';
  if (!isLocalTarget(targetUrl) && !allowProdMutation) {
    throw new Error(
      `[MUTATION SAFETY GUARD] Stateful E2E mutation test blocked for non-local target "${targetUrl}". ` +
        'Set -e ALLOW_PROD_MUTATION=true if you intentionally want to run E2E mutations on staging/production.'
    );
  }
}

/**
 * Allows overriding stages cleanly via -e VUS=2 -e DURATION=3s (or --vus/--duration).
 */
export function buildScenarioOptions(defaultStages, gracefulRampDown = '15s') {
  if (__ENV.VUS || __ENV.DURATION) {
    return {
      vus: Number(__ENV.VUS || 2),
      duration: __ENV.DURATION || '10s',
    };
  }
  return {
    scenarios: {
      default: {
        executor: 'ramping-vus',
        startVUs: 0,
        stages: defaultStages,
        gracefulRampDown,
      },
    },
  };
}

export function safeJson(res) {
  try {
    return res && res.body ? JSON.parse(res.body) : null;
  } catch {
    return null;
  }
}

export function recordResponse(res, label, { validateEnvelope = false, expectedStatuses = [200] } = {}) {
  const isNetworkErr = res.status === 0;
  const isServerErr = res.status >= 500;
  const isRateLimited = res.status === 429;
  const expectedSet = Array.isArray(expectedStatuses) ? expectedStatuses : [expectedStatuses];
  const isExpected = expectedSet.includes(res.status);
  const isUnexpectedClientErr = res.status >= 400 && res.status < 500 && !isRateLimited && !isExpected;

  if (isNetworkErr) {
    networkErrors.add(1);
  }
  if (isServerErr) {
    serverErrors.add(1);
  }
  if (isRateLimited) {
    rateLimited.add(1);
  }
  if (isUnexpectedClientErr) {
    clientErrors.add(1);
  }

  appErrorRate.add(isNetworkErr || isServerErr || !isExpected ? 1 : 0);

  const checks = {
    [`${label}: status in [${expectedSet.join(',')}]`]: (r) => expectedSet.includes(r.status),
    [`${label}: not 5xx or network error`]: (r) => r.status > 0 && r.status < 500,
  };

  if (validateEnvelope) {
    checks[`${label}: envelope success=true`] = (r) => {
      try {
        const parsed = r.json();
        return Boolean(parsed && parsed.success === true);
      } catch {
        return false;
      }
    };
  }

  return check(res, checks);
}

/**
 * Generic request helper that adds X-Requested-With: app on mutations and records metrics.
 */
export function apiRequest(
  method,
  url,
  body = null,
  {
    token = '',
    headers = {},
    isMultipart = false,
    omitCsrf = false,
    expectedStatuses = [200],
    label = `${method} ${url}`,
    validateEnvelope = false,
    responseType = 'text',
    timeout = '30s',
  } = {}
) {
  const upperMethod = method.toUpperCase();
  const reqHeaders = { ...headers };

  if (token && !reqHeaders.Authorization) {
    reqHeaders.Authorization = `Bearer ${token}`;
  }

  if (upperMethod !== 'GET' && upperMethod !== 'HEAD' && upperMethod !== 'OPTIONS' && !omitCsrf) {
    if (!reqHeaders['X-Requested-With']) {
      reqHeaders['X-Requested-With'] = 'app';
    }
  }

  let payload = body;
  if (!isMultipart && body !== null && typeof body === 'object') {
    if (!reqHeaders['Content-Type']) {
      reqHeaders['Content-Type'] = 'application/json';
    }
    payload = JSON.stringify(body);
  }

  const res = http.request(upperMethod, url, payload, {
    headers: reqHeaders,
    jar: new http.CookieJar(),
    responseType,
    timeout,
    tags: { name: label },
  });

  recordResponse(res, label, { validateEnvelope, expectedStatuses });
  return res;
}

export function loginUser(baseUrl, email, password) {
  const res = http.post(
    `${baseUrl}/api/v1/auth/login`,
    JSON.stringify({ email, password }),
    {
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
      },
      jar: new http.CookieJar(),
      responseType: 'text',
      tags: { name: 'POST /api/v1/auth/login' },
    }
  );

  if (res.status !== 200) {
    throw new Error(
      `[AUTH LOGIN FAILED] (${email}) POST /api/v1/auth/login -> HTTP ${res.status}: ${res.body || 'empty body'}`
    );
  }

  const parsed = safeJson(res);
  let token = parsed?.data?.token || '';
  if (!token && res.cookies && res.cookies.gilabs_session && res.cookies.gilabs_session.length > 0) {
    token = res.cookies.gilabs_session[0].value;
  }
  if (!token) {
    throw new Error(`[AUTH LOGIN FAILED] (${email}) Login returned 200 but no session token.`);
  }

  return {
    token,
    user: parsed?.data?.user || null,
    org: parsed?.data?.org || null,
    role: parsed?.data?.role || parsed?.data?.user?.staff_role || '',
    permissions: parsed?.data?.permissions || [],
  };
}

export function registerClient(baseUrl, { email, password, whatsapp, name, orgName }) {
  const res = http.post(
    `${baseUrl}/api/v1/auth/register`,
    JSON.stringify({
      email,
      password,
      whatsapp,
      name,
      org_name: orgName,
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
      },
      jar: new http.CookieJar(),
      responseType: 'text',
      tags: { name: 'POST /api/v1/auth/register' },
    }
  );

  if (res.status !== 201 && res.status !== 200) {
    throw new Error(
      `[REGISTER FAILED] (${email}) POST /api/v1/auth/register -> HTTP ${res.status}: ${res.body || 'empty body'}`
    );
  }

  const parsed = safeJson(res);
  const token = parsed?.data?.token || '';
  if (!token) {
    throw new Error(`[REGISTER FAILED] (${email}) Registration succeeded without token.`);
  }

  return {
    token,
    user: parsed?.data?.user || null,
    org: parsed?.data?.org || null,
    role: parsed?.data?.role || 'client_owner',
    permissions: parsed?.data?.permissions || [],
  };
}

export function logoutUser(baseUrl, token) {
  if (!token) return;
  http.post(`${baseUrl}/api/v1/auth/logout`, null, {
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Requested-With': 'app',
    },
    jar: new http.CookieJar(),
    tags: { name: 'POST /api/v1/auth/logout' },
  });
}

/**
 * Authenticates once in setup() to avoid triggering the login rate limiter
 * (5 failed attempts / 15m) and Argon2id CPU saturation across thousands of VUs.
 */
export function setupAuth(baseUrl) {
  const cfg = getConfig();

  if (cfg.token) {
    return { token: cfg.token, managedSession: false, role: cfg.role };
  }

  if (!cfg.email || !cfg.password) {
    return { token: null, managedSession: false, role: cfg.role };
  }

  const session = loginUser(baseUrl, cfg.email, cfg.password);
  return {
    token: session.token,
    managedSession: true,
    role: cfg.role || session.role || 'client_owner',
    orgId: session.org?.id || '',
  };
}

export function teardownAuth(baseUrl, data) {
  if (!data || !data.managedSession || !data.token) {
    return;
  }
  logoutUser(baseUrl, data.token);
}

/**
 * Resolves sessions for multiple roles when configured via env vars.
 */
export function setupMultiRoleAuth(baseUrl) {
  const cfg = getConfig();
  const result = {
    client: null,
    staffAdmin: null,
    staffEngineer: null,
  };

  if (cfg.clientToken) {
    result.client = { token: cfg.clientToken, managedSession: false, role: cfg.role || 'client_owner', orgId: '' };
  } else if (cfg.clientEmail && cfg.clientPassword) {
    const s = loginUser(baseUrl, cfg.clientEmail, cfg.clientPassword);
    result.client = { token: s.token, managedSession: true, role: s.role || cfg.role || 'client_owner', orgId: s.org?.id || '' };
  }

  if (cfg.staffAdminToken) {
    result.staffAdmin = { token: cfg.staffAdminToken, managedSession: false, role: 'staff_admin' };
  } else if (cfg.staffAdminEmail && cfg.staffAdminPassword) {
    const s = loginUser(baseUrl, cfg.staffAdminEmail, cfg.staffAdminPassword);
    result.staffAdmin = { token: s.token, managedSession: true, role: 'staff_admin' };
  }

  if (cfg.staffEngineerToken) {
    result.staffEngineer = { token: cfg.staffEngineerToken, managedSession: false, role: 'staff_engineer' };
  } else if (cfg.staffEngineerEmail && cfg.staffEngineerPassword) {
    const s = loginUser(baseUrl, cfg.staffEngineerEmail, cfg.staffEngineerPassword);
    result.staffEngineer = { token: s.token, managedSession: true, role: 'staff_engineer' };
  }

  return result;
}

export function teardownMultiRoleAuth(baseUrl, sessions) {
  if (!sessions) return;
  for (const key of ['client', 'staffAdmin', 'staffEngineer']) {
    const s = sessions[key];
    if (s && s.managedSession && s.token) {
      logoutUser(baseUrl, s.token);
    }
  }
}

export function runPublicApiJourney(baseUrl, validateEnvelope = false) {
  const endpoints = [
    { method: 'GET', path: '/api/v1/health', label: 'GET /api/v1/health', envCheck: validateEnvelope },
    { method: 'HEAD', path: '/api/v1/health', label: 'HEAD /api/v1/health', envCheck: false },
    { method: 'GET', path: '/api/v1/ready', label: 'GET /api/v1/ready', envCheck: validateEnvelope },
    { method: 'HEAD', path: '/api/v1/ready', label: 'HEAD /api/v1/ready', envCheck: false },
    { method: 'GET', path: '/api/v1/billing/plans', label: 'GET /api/v1/billing/plans', envCheck: validateEnvelope },
    { method: 'GET', path: '/api/v1/maintenance/tiers', label: 'GET /api/v1/maintenance/tiers', envCheck: validateEnvelope },
  ];

  for (const ep of endpoints) {
    const res = http.request(ep.method, `${baseUrl}${ep.path}`, null, {
      jar: new http.CookieJar(),
      tags: { name: ep.label },
    });
    recordResponse(res, ep.label, { validateEnvelope: ep.envCheck });
  }
}

export function getReadPathsForRole(role = 'client_owner') {
  if (role === 'staff' || role === 'staff_admin') {
    return [
      '/api/v1/auth/me',
      '/api/v1/staff/orgs',
      '/api/v1/staff/audit-logs',
      '/api/v1/staff/feedbacks/summary',
      '/api/v1/staff/feedbacks',
      '/api/v1/staff/team',
      '/api/v1/staff/activity-logs',
      '/api/v1/staff/billing/plans',
      '/api/v1/staff/billing/clients',
      '/api/v1/staff/billing/analytics',
      '/api/v1/staff/payments',
      '/api/v1/notifications',
      '/api/v1/notifications/summary',
      '/api/v1/account/notifications',
      '/api/v1/feedback/mine',
    ];
  }

  if (role === 'staff_engineer') {
    return [
      '/api/v1/auth/me',
      '/api/v1/staff/orgs',
      '/api/v1/staff/audit-logs',
      '/api/v1/staff/assets',
      '/api/v1/staff/assets/summary',
      '/api/v1/staff/requests',
      '/api/v1/staff/change-requests',
      '/api/v1/staff/consultations',
      '/api/v1/staff/maintenance/summary',
      '/api/v1/staff/maintenance/apps',
      '/api/v1/staff/maintenance/tickets',
      '/api/v1/staff/maintenance/deploy-requests',
      '/api/v1/staff/maintenance/servers',
      '/api/v1/staff/workspace/orgs',
      '/api/v1/notifications',
      '/api/v1/notifications/summary',
      '/api/v1/account/notifications',
    ];
  }

  const clientPaths = [
    '/api/v1/auth/me',
    '/api/v1/orgs/current',
    '/api/v1/team/members',
    '/api/v1/feedback/mine',
    '/api/v1/account/notifications',
    '/api/v1/notifications',
    '/api/v1/notifications/summary',
    '/api/v1/assets',
    '/api/v1/assets/summary',
    '/api/v1/requests',
    '/api/v1/requests/capacity',
    '/api/v1/consultations/quota',
    '/api/v1/consultations',
    '/api/v1/maintenance/summary',
    '/api/v1/maintenance/apps',
    '/api/v1/maintenance/deploy-requests',
    '/api/v1/workspace/threads',
    '/api/v1/workspace/messages',
  ];

  if (role !== 'client_member') {
    clientPaths.push('/api/v1/billing/subscription', '/api/v1/billing/invoices');
  }

  return clientPaths;
}

export function runAuthenticatedReadJourney(baseUrl, token, role = 'client_owner', validateEnvelope = false) {
  if (!token) {
    return;
  }

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const paths = getReadPathsForRole(role);
  for (const path of paths) {
    const label = `GET ${path}`;
    const res = http.get(`${baseUrl}${path}`, {
      headers,
      jar: new http.CookieJar(),
      tags: { name: label },
    });
    recordResponse(res, label, { validateEnvelope });
  }
}

export function thinkTime() {
  const cfg = getConfig();
  const span = Math.max(0, cfg.thinkMax - cfg.thinkMin);
  sleep(cfg.thinkMin + Math.random() * span);
}

function fmtNum(val, digits = 2) {
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    return 'n/a';
  }
  return val.toFixed(digits);
}

function countThresholdFailures(data) {
  let failed = 0;
  for (const metric of Object.values(data.metrics || {})) {
    if (!metric.thresholds) continue;
    for (const th of Object.values(metric.thresholds)) {
      if (!th.ok) failed++;
    }
  }
  return failed;
}

function collectFailedChecks(group, out = []) {
  if (!group) return out;
  for (const c of group.checks || []) {
    if (c.fails > 0) {
      out.push(`${c.name} (passes=${c.passes}, fails=${c.fails})`);
    }
  }
  for (const sub of group.groups || []) {
    collectFailedChecks(sub, out);
  }
  return out;
}

export function createHandleSummary(testName) {
  return function handleSummary(data) {
    const metrics = data.metrics || {};
    const reqs = metrics.http_reqs?.values || {};
    const dur = metrics.http_req_duration?.values || {};
    const failed = metrics.http_req_failed?.values || {};
    const err5xx = metrics.http_server_errors_5xx?.values?.count ?? 0;
    const netErr = metrics.http_network_errors?.values?.count ?? 0;
    const err429 = metrics.http_rate_limited_429?.values?.count ?? 0;
    const err4xx = metrics.http_client_errors_4xx?.values?.count ?? 0;
    const checks = metrics.checks?.values || {};
    const thresholdFails = countThresholdFailures(data);
    const failedChecks = collectFailedChecks(data.root_group);

    const lines = [
      '',
      `==================== k6 Summary: ${testName} ====================`,
      `Total Requests   : ${reqs.count ?? 0} (${fmtNum(reqs.rate)} req/s)`,
      `Checks Passed    : ${checks.passes ?? 0} / ${(checks.passes ?? 0) + (checks.fails ?? 0)}`,
      `HTTP Failed Rate : ${fmtNum((failed.rate ?? 0) * 100)}%`,
      `5xx Server Errors: ${err5xx}`,
      `Network Errors   : ${netErr}`,
      `429 Rate Limited : ${err429}`,
      `Other 4xx Errors : ${err4xx}`,
      `Latency (ms)     : p50=${fmtNum(dur.med)} | p95=${fmtNum(dur['p(95)'])} | p99=${fmtNum(dur['p(99)'])} | max=${fmtNum(dur.max)}`,
      `Thresholds       : ${thresholdFails === 0 ? 'PASSED' : `FAILED (${thresholdFails} threshold(s) breached)`}`,
      ...(failedChecks.length > 0 ? ['Failed Checks    :', ...failedChecks.map((f) => `  - ${f}`)] : []),
      '====================================================================',
      '',
    ];

    const outputs = {
      stdout: lines.join('\n'),
    };

    const summaryOut = (__ENV.SUMMARY_OUT || '').trim();
    if (summaryOut) {
      outputs[summaryOut] = JSON.stringify(data, null, 2);
    }

    return outputs;
  };
}

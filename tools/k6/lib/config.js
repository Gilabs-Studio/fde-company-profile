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
    email: (__ENV.TEST_EMAIL || '').trim(),
    password: __ENV.TEST_PASSWORD || '',
    token: (__ENV.TEST_TOKEN || '').trim(),
    role,
    thinkMin: Number.isFinite(thinkMin) ? thinkMin : 0.5,
    thinkMax: Number.isFinite(thinkMax) ? thinkMax : 1.5,
    summaryOut: (__ENV.SUMMARY_OUT || '').trim(),
  };
}

function isLocalTarget(targetUrl) {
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

export function recordResponse(res, label, { validateEnvelope = false } = {}) {
  const isNetworkErr = res.status === 0;
  const isServerErr = res.status >= 500;
  const isRateLimited = res.status === 429;
  const isClientErr = res.status >= 400 && res.status < 500 && !isRateLimited;

  if (isNetworkErr) {
    networkErrors.add(1);
  }
  if (isServerErr) {
    serverErrors.add(1);
  }
  if (isRateLimited) {
    rateLimited.add(1);
  }
  if (isClientErr) {
    clientErrors.add(1);
  }

  appErrorRate.add(isNetworkErr || isServerErr ? 1 : 0);

  const checks = {
    [`${label}: status 200`]: (r) => r.status === 200,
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

  const res = http.post(
    `${baseUrl}/api/v1/auth/login`,
    JSON.stringify({
      email: cfg.email,
      password: cfg.password,
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'app',
      },
      // Required because heavy tests set discardResponseBodies: true globally
      responseType: 'text',
      tags: { name: 'POST /api/v1/auth/login' },
    }
  );

  if (res.status !== 200) {
    throw new Error(
      `[AUTH SETUP FAILED] POST /api/v1/auth/login returned HTTP ${res.status}: ${res.body || 'empty body'}`
    );
  }

  let token = '';
  try {
    const parsed = JSON.parse(res.body);
    token = parsed?.data?.token || '';
  } catch (err) {
    throw new Error(`[AUTH SETUP FAILED] Invalid JSON from login response: ${err.message}`);
  }

  if (!token && res.cookies && res.cookies.gilabs_session && res.cookies.gilabs_session.length > 0) {
    token = res.cookies.gilabs_session[0].value;
  }

  if (!token) {
    throw new Error('[AUTH SETUP FAILED] Login succeeded but no session token was returned.');
  }

  return { token, managedSession: true, role: cfg.role };
}

export function teardownAuth(baseUrl, data) {
  if (!data || !data.managedSession || !data.token) {
    return;
  }

  http.post(`${baseUrl}/api/v1/auth/logout`, null, {
    headers: {
      Authorization: `Bearer ${data.token}`,
      'X-Requested-With': 'app',
    },
    tags: { name: 'POST /api/v1/auth/logout' },
  });
}

export function runPublicApiJourney(baseUrl, validateEnvelope = false) {
  const endpoints = [
    { path: '/api/v1/health', label: 'GET /api/v1/health' },
    { path: '/api/v1/ready', label: 'GET /api/v1/ready' },
    { path: '/api/v1/billing/plans', label: 'GET /api/v1/billing/plans' },
    { path: '/api/v1/maintenance/tiers', label: 'GET /api/v1/maintenance/tiers' },
  ];

  for (const ep of endpoints) {
    const res = http.get(`${baseUrl}${ep.path}`, {
      tags: { name: ep.label },
    });
    recordResponse(res, ep.label, { validateEnvelope });
  }
}

export function runAuthenticatedReadJourney(baseUrl, token, role = 'client_owner', validateEnvelope = false) {
  if (!token) {
    return;
  }

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  let paths;
  if (role === 'staff') {
    paths = [
      '/api/v1/auth/me',
      '/api/v1/staff/orgs',
      '/api/v1/staff/requests',
      '/api/v1/staff/billing/clients',
      '/api/v1/staff/maintenance/summary',
      '/api/v1/notifications/summary',
    ];
  } else {
    paths = [
      '/api/v1/auth/me',
      '/api/v1/orgs/current',
      '/api/v1/requests',
      '/api/v1/requests/capacity',
      '/api/v1/consultations',
      '/api/v1/maintenance/summary',
      '/api/v1/workspace/threads',
      '/api/v1/notifications/summary',
    ];
    if (role !== 'client_member') {
      paths.push('/api/v1/billing/subscription', '/api/v1/billing/invoices');
    }
  }

  for (const path of paths) {
    const label = `GET ${path}`;
    const res = http.get(`${baseUrl}${path}`, {
      headers,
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

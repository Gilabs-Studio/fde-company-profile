import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate } from 'k6/metrics';
import {
  getConfig,
  isLocalTarget,
  assertTargetAllowed,
  buildScenarioOptions,
  setupMultiRoleAuth,
  teardownMultiRoleAuth,
  registerClient,
  logoutUser,
  serverErrors,
  networkErrors,
  createHandleSummary,
} from '../lib/config.js';
import { dummyEmail, dummyWhatsapp, uniqueTag } from '../lib/fixtures.js';

const sseVus = Math.max(2, Number(__ENV.SSE_VUS || 200));
const sseHoldMs = Number(__ENV.SSE_HOLD_MS || 1500);

export const sseConnected = new Counter('sse_streams_connected');
export const sseErrors = new Counter('sse_stream_errors');
export const sseErrorRate = new Rate('sse_error_rate');

export const options = {
  ...buildScenarioOptions(
    [
      { duration: '20s', target: Math.max(2, Math.round(sseVus * 0.25)) },
      { duration: '30s', target: sseVus },
      { duration: '1m', target: sseVus },
      { duration: '15s', target: 0 },
    ],
    '15s'
  ),
  discardResponseBodies: false,
  thresholds: {
    http_server_errors_5xx: ['count==0'],
    sse_error_rate: ['rate==0'],
    sse_streams_connected: ['count>0'],
  },
};

function probeSseEndpoint(url, token, label) {
  if (!token) {
    // Unauthenticated guard check: must cleanly reject with 401, never 5xx
    const unauthRes = http.get(url, {
      headers: { Accept: 'text/event-stream' },
      jar: new http.CookieJar(),
      tags: { name: `${label} (unauth)` },
    });
    const okUnauth = unauthRes.status === 401;
    if (unauthRes.status >= 500) serverErrors.add(1);
    if (unauthRes.status === 0) networkErrors.add(1);
    if (!okUnauth) sseErrors.add(1);
    sseErrorRate.add(okUnauth ? 0 : 1);
    check(unauthRes, { [`${label} unauth -> 401`]: (r) => r.status === 401 });
    return;
  }

  const res = http.get(url, {
    headers: {
      Accept: 'text/event-stream',
      Authorization: `Bearer ${token}`,
    },
    jar: new http.CookieJar(),
    timeout: `${sseHoldMs}ms`,
    tags: { name: label },
  });

  // Note: holding an open SSE stream until client timeout yields error_code 1050 (status 0 or 200).
  const isIntentionalTimeout = res.error_code === 1050 && (res.status === 0 || res.status === 200);
  const isClean200 = res.status === 200;
  const isServerErr = res.status >= 500;
  const isUnexpectedNetErr = res.status === 0 && res.error_code !== 1050;
  const isUnexpected4xx = res.status >= 400 && res.status < 500;

  if (isServerErr) serverErrors.add(1);
  if (isUnexpectedNetErr) networkErrors.add(1);

  const healthy = (isClean200 || isIntentionalTimeout) && !isServerErr && !isUnexpected4xx && !isUnexpectedNetErr;
  if (healthy) {
    sseConnected.add(1);
    sseErrorRate.add(0);
  } else {
    sseErrors.add(1);
    sseErrorRate.add(1);
  }

  check(res, {
    [`${label}: connected without 4xx/5xx`]: () => healthy,
  });
}

export function setup() {
  const cfg = getConfig();
  assertTargetAllowed(true, cfg.baseUrl);

  const sessions = setupMultiRoleAuth(cfg.baseUrl);
  let autoRegistered = false;

  if (!sessions.client && (isLocalTarget(cfg.baseUrl) || __ENV.AUTO_REGISTER_CLIENT === 'true')) {
    const reg = registerClient(cfg.baseUrl, {
      email: dummyEmail('k6-sse'),
      password: 'K6SsePassword12345',
      whatsapp: dummyWhatsapp(1),
      name: 'K6 SSE Tester',
      orgName: `K6 SSE Org ${uniqueTag('org')}`,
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
    sessions,
    autoRegistered,
  };
}

export default function (data) {
  const clientToken = data.sessions?.client?.token || '';
  const orgId = data.sessions?.client?.orgId || '';
  const staffAdminToken = data.sessions?.staffAdmin?.token || '';
  const staffEngToken = data.sessions?.staffEngineer?.token || '';

  probeSseEndpoint(`${data.baseUrl}/api/v1/events/stream`, clientToken, 'SSE GET /api/v1/events/stream');
  probeSseEndpoint(`${data.baseUrl}/api/v1/workspace/stream`, clientToken, 'SSE GET /api/v1/workspace/stream');

  const staffEventsToken = staffAdminToken || staffEngToken;
  probeSseEndpoint(`${data.baseUrl}/api/v1/staff/events/stream`, staffEventsToken, 'SSE GET /api/v1/staff/events/stream');

  if (staffEngToken && orgId) {
    probeSseEndpoint(
      `${data.baseUrl}/api/v1/staff/workspace/stream?org_id=${encodeURIComponent(orgId)}`,
      staffEngToken,
      'SSE GET /api/v1/staff/workspace/stream'
    );
  } else {
    probeSseEndpoint(
      `${data.baseUrl}/api/v1/staff/workspace/stream?org_id=missing`,
      '',
      'SSE GET /api/v1/staff/workspace/stream'
    );
  }

  sleep(0.2);
}

export function teardown(data) {
  if (!data) return;
  teardownMultiRoleAuth(data.baseUrl, data.sessions);
  if (data.autoRegistered && data.sessions?.client?.token) {
    logoutUser(data.baseUrl, data.sessions.client.token);
  }
}

export const handleSummary = createHandleSummary('sse');

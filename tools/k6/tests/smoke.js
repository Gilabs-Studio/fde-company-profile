import {
  getConfig,
  setupAuth,
  teardownAuth,
  runPublicApiJourney,
  runAuthenticatedReadJourney,
  thinkTime,
  createHandleSummary,
} from '../lib/config.js';

export const options = {
  vus: Number(__ENV.SMOKE_VUS || 2),
  duration: __ENV.SMOKE_DURATION || '15s',
  discardResponseBodies: false,
  thresholds: {
    http_req_failed: ['rate<0.01'],
    app_error_rate: ['rate==0'],
    http_req_duration: ['p(95)<500'],
  },
};

export function setup() {
  const cfg = getConfig();
  return setupAuth(cfg.baseUrl);
}

export default function (data) {
  const cfg = getConfig();
  runPublicApiJourney(cfg.baseUrl, true);
  if (data && data.token) {
    runAuthenticatedReadJourney(cfg.baseUrl, data.token, data.role, true);
  }
  thinkTime();
}

export function teardown(data) {
  const cfg = getConfig();
  teardownAuth(cfg.baseUrl, data);
}

export const handleSummary = createHandleSummary('smoke');

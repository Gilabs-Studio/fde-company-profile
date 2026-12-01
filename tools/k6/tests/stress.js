import {
  getConfig,
  assertTargetAllowed,
  buildScenarioOptions,
  setupAuth,
  teardownAuth,
  runPublicApiJourney,
  runAuthenticatedReadJourney,
  thinkTime,
  createHandleSummary,
} from '../lib/config.js';

const peakVus = Math.max(4, Number(__ENV.PEAK_VUS || 2000));

export const options = {
  ...buildScenarioOptions(
    [
      { duration: '1m', target: Math.max(1, Math.round(peakVus * 0.1)) },
      { duration: '2m', target: Math.max(1, Math.round(peakVus * 0.25)) },
      { duration: '2m', target: Math.max(1, Math.round(peakVus * 0.5)) },
      { duration: '3m', target: peakVus },
      { duration: '2m', target: peakVus },
      { duration: '1m', target: 0 },
    ],
    '30s'
  ),
  discardResponseBodies: true,
  thresholds: {
    http_server_errors_5xx: ['count==0'],
    http_network_errors: ['count==0'],
    app_error_rate: ['rate<0.02'],
    http_req_duration: ['p(95)<2000'],
  },
};

export function setup() {
  const cfg = getConfig();
  assertTargetAllowed(true, cfg.baseUrl);
  return setupAuth(cfg.baseUrl);
}

export default function (data) {
  const cfg = getConfig();
  runPublicApiJourney(cfg.baseUrl, false);
  if (data && data.token) {
    runAuthenticatedReadJourney(cfg.baseUrl, data.token, data.role, false);
  }
  thinkTime();
}

export function teardown(data) {
  const cfg = getConfig();
  teardownAuth(cfg.baseUrl, data);
}

export const handleSummary = createHandleSummary('stress');

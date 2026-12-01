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

const spikeVus = Math.max(10, Number(__ENV.SPIKE_VUS || 1500));

export const options = {
  ...buildScenarioOptions(
    [
      { duration: '30s', target: 50 },
      { duration: '15s', target: spikeVus },
      { duration: '1m', target: spikeVus },
      { duration: '15s', target: 50 },
      { duration: '1m', target: 50 },
      { duration: '15s', target: 0 },
    ],
    '15s'
  ),
  discardResponseBodies: true,
  thresholds: {
    http_server_errors_5xx: ['count==0'],
    http_network_errors: ['count==0'],
    app_error_rate: ['rate<0.02'],
    http_req_duration: ['p(95)<2500'],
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

export const handleSummary = createHandleSummary('spike');

import http from 'k6/http';
import {
  getConfig,
  assertTargetAllowed,
  buildScenarioOptions,
  recordResponse,
  thinkTime,
  createHandleSummary,
} from '../lib/config.js';

const targetVus = Math.max(2, Number(__ENV.TARGET_VUS || 1000));

export const options = {
  ...buildScenarioOptions(
    [
      { duration: '1m', target: Math.max(1, Math.round(targetVus * 0.25)) },
      { duration: '1m', target: targetVus },
      { duration: '2m', target: targetVus },
      { duration: '1m', target: 0 },
    ],
    '15s'
  ),
  discardResponseBodies: true,
  thresholds: {
    http_server_errors_5xx: ['count==0'],
    http_network_errors: ['count==0'],
    app_error_rate: ['rate<0.01'],
    http_req_duration: ['p(95)<1500'],
  },
};

export function setup() {
  const cfg = getConfig();
  assertTargetAllowed(true, cfg.webBaseUrl);
  return { webBaseUrl: cfg.webBaseUrl };
}

export default function (data) {
  const pages = ['/', '/pricing', '/login', '/signup', '/terms', '/privacy'];
  for (const page of pages) {
    const label = `GET ${page}`;
    const res = http.get(`${data.webBaseUrl}${page}`, {
      tags: { name: label },
    });
    recordResponse(res, label, { validateEnvelope: false });
  }
  thinkTime();
}

export const handleSummary = createHandleSummary('web-ssr');

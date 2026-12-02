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
const webP95Ms = Number(__ENV.WEB_P95_MS || 1500);

const PUBLIC_PAGES = [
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

const PORTAL_PAGES = [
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
    http_req_duration: [`p(95)<${webP95Ms}`],
  },
};

export function setup() {
  const cfg = getConfig();
  assertTargetAllowed(true, cfg.webBaseUrl);
  return {
    webBaseUrl: cfg.webBaseUrl,
    includePortalRoutes: __ENV.INCLUDE_PORTAL_ROUTES !== 'false',
  };
}

export default function (data) {
  for (const page of PUBLIC_PAGES) {
    const label = `GET ${page}`;
    const res = http.get(`${data.webBaseUrl}${page}`, {
      tags: { name: label },
    });
    recordResponse(res, label, { expectedStatuses: [200] });
  }

  if (data.includePortalRoutes) {
    for (const page of PORTAL_PAGES) {
      const label = `GET ${page}`;
      const res = http.get(`${data.webBaseUrl}${page}`, {
        redirects: 0,
        tags: { name: label },
      });
      // Portal SSR returns 200 shell or 302/307/308 redirect; never 5xx or 404
      recordResponse(res, label, { expectedStatuses: [200, 302, 307, 308] });
    }
  }

  thinkTime();
}

export const handleSummary = createHandleSummary('web-ssr');

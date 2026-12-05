import { check } from 'k6';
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

const e2eVus = Math.max(1, Number(__ENV.E2E_VUS || 1));
const e2eIterations = Math.max(e2eVus, Number(__ENV.E2E_ITERATIONS || e2eVus));

export const options = {
  vus: e2eVus,
  iterations: e2eIterations,
  discardResponseBodies: false,
  thresholds: {
    http_server_errors_5xx: ['count==0'],
    http_network_errors: ['count==0'],
    app_error_rate: ['rate==0'],
  },
};

export function setup() {
  const cfg = getConfig();
  assertMutationAllowed(cfg.baseUrl);
  return {
    baseUrl: cfg.baseUrl,
    sessions: setupMultiRoleAuth(cfg.baseUrl),
  };
}

export default function (data) {
  const baseUrl = data.baseUrl;
  const staffAdminToken = data.sessions?.staffAdmin?.token || '';
  const staffEngToken = data.sessions?.staffEngineer?.token || '';

  // 1. Health & Readiness (GET + HEAD)
  apiRequest('GET', `${baseUrl}/api/v1/health`, null, { expectedStatuses: [200], label: 'GET /api/v1/health', validateEnvelope: true });
  apiRequest('HEAD', `${baseUrl}/api/v1/health`, null, { expectedStatuses: [200], label: 'HEAD /api/v1/health' });
  apiRequest('GET', `${baseUrl}/api/v1/ready`, null, { expectedStatuses: [200], label: 'GET /api/v1/ready', validateEnvelope: true });
  apiRequest('HEAD', `${baseUrl}/api/v1/ready`, null, { expectedStatuses: [200], label: 'HEAD /api/v1/ready' });

  // 2. Register + Login + Profile + Password Change + Forgot/Reset
  const clientEmail = dummyEmail('k6-core-owner');
  const password1 = 'K6CorePassword12345';
  const password2 = 'K6CorePassword67890';
  const reg = registerClient(baseUrl, {
    email: clientEmail,
    password: password1,
    whatsapp: dummyWhatsapp(101),
    name: 'K6 Core Owner',
    orgName: `K6 Core Org ${uniqueTag('org')}`,
  });

  let clientToken = reg.token;
  const orgId = reg.org?.id || '';

  try {
    apiRequest('GET', `${baseUrl}/api/v1/auth/me`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/auth/me',
      validateEnvelope: true,
    });

    apiRequest(
      'PATCH',
      `${baseUrl}/api/v1/auth/profile`,
      { name: 'K6 Core Owner Updated', whatsapp: dummyWhatsapp(102) },
      { token: clientToken, expectedStatuses: [200], label: 'PATCH /api/v1/auth/profile', validateEnvelope: true }
    );

    apiRequest(
      'POST',
      `${baseUrl}/api/v1/auth/password/change`,
      { current_password: password1, new_password: password2 },
      { token: clientToken, expectedStatuses: [200], label: 'POST /api/v1/auth/password/change', validateEnvelope: true }
    );

    // Logout & re-login with new password
    apiRequest('POST', `${baseUrl}/api/v1/auth/logout`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'POST /api/v1/auth/logout',
    });

    const relogin = loginUser(baseUrl, clientEmail, password2);
    clientToken = relogin.token;

    apiRequest(
      'POST',
      `${baseUrl}/api/v1/auth/password/change`,
      { current_password: password2, new_password: password1 },
      { token: clientToken, expectedStatuses: [200], label: 'POST /api/v1/auth/password/change (restore)' }
    );

    apiRequest(
      'POST',
      `${baseUrl}/api/v1/auth/password/forgot`,
      { email: clientEmail },
      { expectedStatuses: [200], label: 'POST /api/v1/auth/password/forgot', validateEnvelope: true }
    );

    apiRequest(
      'POST',
      `${baseUrl}/api/v1/auth/password/reset`,
      { token: 'invalid-k6-reset-token', new_password: 'NewPassword12345' },
      { expectedStatuses: [400, 404], label: 'POST /api/v1/auth/password/reset (invalid token)' }
    );

    // Invites preview/accept (negative token or real INVITE_TOKEN from env)
    const testInviteToken = (__ENV.INVITE_TOKEN || '').trim();
    if (testInviteToken) {
      apiRequest('GET', `${baseUrl}/api/v1/auth/invites/${testInviteToken}`, null, {
        expectedStatuses: [200],
        label: 'GET /api/v1/auth/invites/:token',
      });
      apiRequest(
        'POST',
        `${baseUrl}/api/v1/auth/invites/${testInviteToken}/accept`,
        { name: 'K6 Invited Member', password: 'K6InvitedPassword123', whatsapp: dummyWhatsapp(103) },
        { expectedStatuses: [200], label: 'POST /api/v1/auth/invites/:token/accept' }
      );
    } else {
      apiRequest('GET', `${baseUrl}/api/v1/auth/invites/invalid-k6-invite-token`, null, {
        expectedStatuses: [404],
        label: 'GET /api/v1/auth/invites/:token (404 invalid)',
      });
      apiRequest(
        'POST',
        `${baseUrl}/api/v1/auth/invites/invalid-k6-invite-token/accept`,
        { name: 'K6 Ghost', password: 'K6GhostPassword123' },
        { expectedStatuses: [404], label: 'POST /api/v1/auth/invites/:token/accept (404 invalid)' }
      );
    }

    // 3. Client Organization & Team
    apiRequest('GET', `${baseUrl}/api/v1/orgs/current`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/orgs/current',
      validateEnvelope: true,
    });
    apiRequest(
      'PATCH',
      `${baseUrl}/api/v1/orgs/current`,
      { name: `K6 Core Org Renamed ${uniqueTag('r')}` },
      { token: clientToken, expectedStatuses: [200], label: 'PATCH /api/v1/orgs/current', validateEnvelope: true }
    );

    apiRequest('GET', `${baseUrl}/api/v1/team/members`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/team/members',
      validateEnvelope: true,
    });

    const invRes = apiRequest(
      'POST',
      `${baseUrl}/api/v1/team/invites`,
      { email: dummyEmail('k6-team-invite'), role: 'client_member' },
      { token: clientToken, expectedStatuses: [200, 201], label: 'POST /api/v1/team/invites', validateEnvelope: true }
    );
    const inviteId = safeJson(invRes)?.data?.id;
    if (inviteId) {
      apiRequest('DELETE', `${baseUrl}/api/v1/team/invites/${inviteId}`, null, {
        token: clientToken,
        expectedStatuses: [200],
        label: 'DELETE /api/v1/team/invites/:id',
      });
    }

    // Member role update / delete (if another member exists, else clean 404 check)
    apiRequest(
      'PATCH',
      `${baseUrl}/api/v1/team/members/nonexistent-k6-member`,
      { role: 'client_owner' },
      { token: clientToken, expectedStatuses: [404], label: 'PATCH /api/v1/team/members/:id (404 nonexistent)' }
    );
    apiRequest('DELETE', `${baseUrl}/api/v1/team/members/nonexistent-k6-member`, null, {
      token: clientToken,
      expectedStatuses: [404],
      label: 'DELETE /api/v1/team/members/:id (404 nonexistent)',
    });

    // 4. User Feedback & Notifications
    const fbRes = apiRequest(
      'POST',
      `${baseUrl}/api/v1/feedback`,
      { category: 'saran', message: 'K6 core E2E feedback test message' },
      { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/feedback', validateEnvelope: true }
    );
    const feedbackId = safeJson(fbRes)?.data?.id;

    apiRequest('GET', `${baseUrl}/api/v1/feedback/mine`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/feedback/mine',
      validateEnvelope: true,
    });

    apiRequest('GET', `${baseUrl}/api/v1/account/notifications`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/account/notifications',
      validateEnvelope: true,
    });
    apiRequest(
      'PUT',
      `${baseUrl}/api/v1/account/notifications`,
      { key: 'request_status', enabled: false },
      { token: clientToken, expectedStatuses: [200], label: 'PUT /api/v1/account/notifications (disable)' }
    );
    apiRequest(
      'PUT',
      `${baseUrl}/api/v1/account/notifications`,
      { key: 'request_status', enabled: true },
      { token: clientToken, expectedStatuses: [200], label: 'PUT /api/v1/account/notifications (restore)' }
    );

    const notifListRes = apiRequest('GET', `${baseUrl}/api/v1/notifications`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/notifications',
      validateEnvelope: true,
    });
    apiRequest('GET', `${baseUrl}/api/v1/notifications/summary`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/notifications/summary',
      validateEnvelope: true,
    });
    const notifs = safeJson(notifListRes)?.data || [];
    if (Array.isArray(notifs) && notifs.length > 0 && notifs[0]?.id) {
      apiRequest('POST', `${baseUrl}/api/v1/notifications/${notifs[0].id}/read`, {}, {
        token: clientToken,
        expectedStatuses: [200],
        label: 'POST /api/v1/notifications/:id/read',
      });
    } else {
      apiRequest('POST', `${baseUrl}/api/v1/notifications/nonexistent-k6-notif/read`, {}, {
        token: clientToken,
        expectedStatuses: [200, 404],
        label: 'POST /api/v1/notifications/:id/read (nonexistent)',
      });
    }
    apiRequest(
      'POST',
      `${baseUrl}/api/v1/notifications/read-group`,
      { group_key: 'system' },
      { token: clientToken, expectedStatuses: [200], label: 'POST /api/v1/notifications/read-group' }
    );
    apiRequest(
      'POST',
      `${baseUrl}/api/v1/notifications/read-all`,
      {},
      { token: clientToken, expectedStatuses: [200], label: 'POST /api/v1/notifications/read-all' }
    );

    // 5. Client Assets
    const clientAssetRes = apiRequest(
      'POST',
      `${baseUrl}/api/v1/assets`,
      {
        category: 'client_reference',
        note: 'K6 core E2E client upload',
        file: createPngFile('k6-core-client.png'),
      },
      {
        token: clientToken,
        isMultipart: true,
        expectedStatuses: [201],
        label: 'POST /api/v1/assets',
        validateEnvelope: true,
      }
    );
    const clientAssetId = safeJson(clientAssetRes)?.data?.id;

    apiRequest('GET', `${baseUrl}/api/v1/assets`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/assets',
      validateEnvelope: true,
    });
    apiRequest('GET', `${baseUrl}/api/v1/assets/summary`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/assets/summary',
      validateEnvelope: true,
    });
    if (clientAssetId) {
      apiRequest('GET', `${baseUrl}/api/v1/assets/${clientAssetId}/content`, null, {
        token: clientToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/assets/:id/content',
      });
    }

    // 6. Staff Admin Endpoints
    if (staffAdminToken) {
      apiRequest('GET', `${baseUrl}/api/v1/staff/orgs`, null, {
        token: staffAdminToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/orgs',
        validateEnvelope: true,
      });

      const staffOrgSlug = uniqueTag('k6-staff-org');
      const createdOrgRes = apiRequest(
        'POST',
        `${baseUrl}/api/v1/staff/orgs`,
        { name: `K6 Staff Org ${staffOrgSlug}`, slug: staffOrgSlug, active_slot_limit: 2 },
        { token: staffAdminToken, expectedStatuses: [200, 201], label: 'POST /api/v1/staff/orgs', validateEnvelope: true }
      );
      const createdOrgId = safeJson(createdOrgRes)?.data?.id;
      if (createdOrgId) {
        apiRequest('GET', `${baseUrl}/api/v1/staff/orgs/${createdOrgId}`, null, {
          token: staffAdminToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/staff/orgs/:id',
          validateEnvelope: true,
        });
        apiRequest(
          'PATCH',
          `${baseUrl}/api/v1/staff/orgs/${createdOrgId}`,
          { active_slot_limit: 3 },
          { token: staffAdminToken, expectedStatuses: [200], label: 'PATCH /api/v1/staff/orgs/:id', validateEnvelope: true }
        );
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/orgs/${createdOrgId}/invites`,
          { email: dummyEmail('k6-first-owner') },
          { token: staffAdminToken, expectedStatuses: [200], label: 'POST /api/v1/staff/orgs/:id/invites', validateEnvelope: true }
        );
        apiRequest('GET', `${baseUrl}/api/v1/staff/orgs/${createdOrgId}/members`, null, {
          token: staffAdminToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/staff/orgs/:id/members',
          validateEnvelope: true,
        });
      }

      apiRequest('GET', `${baseUrl}/api/v1/staff/audit-logs`, null, {
        token: staffAdminToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/audit-logs',
        validateEnvelope: true,
      });

      apiRequest('GET', `${baseUrl}/api/v1/staff/feedbacks/summary`, null, {
        token: staffAdminToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/feedbacks/summary',
        validateEnvelope: true,
      });
      apiRequest('GET', `${baseUrl}/api/v1/staff/feedbacks`, null, {
        token: staffAdminToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/feedbacks',
        validateEnvelope: true,
      });
      if (feedbackId) {
        apiRequest(
          'PATCH',
          `${baseUrl}/api/v1/staff/feedbacks/${feedbackId}`,
          { status: 'read' },
          { token: staffAdminToken, expectedStatuses: [200], label: 'PATCH /api/v1/staff/feedbacks/:id', validateEnvelope: true }
        );
      }

      // Staff Team CRUD + Activity Logs + CSV Export
      apiRequest('GET', `${baseUrl}/api/v1/staff/team`, null, {
        token: staffAdminToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/team',
        validateEnvelope: true,
      });
      const tempStaffRes = apiRequest(
        'POST',
        `${baseUrl}/api/v1/staff/team`,
        {
          name: 'K6 Temp Engineer',
          email: dummyEmail('k6-temp-staff'),
          whatsapp: dummyWhatsapp(104),
          staff_role: 'staff_engineer',
          password: 'K6TempStaffPassword123',
          send_welcome_email: false,
        },
        { token: staffAdminToken, expectedStatuses: [201], label: 'POST /api/v1/staff/team', validateEnvelope: true }
      );
      const tempStaffId = safeJson(tempStaffRes)?.data?.id;
      if (tempStaffId) {
        apiRequest(
          'PATCH',
          `${baseUrl}/api/v1/staff/team/${tempStaffId}`,
          { name: 'K6 Temp Engineer Updated' },
          { token: staffAdminToken, expectedStatuses: [200], label: 'PATCH /api/v1/staff/team/:id', validateEnvelope: true }
        );
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/team/${tempStaffId}/reset-password`,
          { mode: 'manual', new_password: 'K6TempResetPassword123' },
          { token: staffAdminToken, expectedStatuses: [200], label: 'POST /api/v1/staff/team/:id/reset-password' }
        );
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/team/${tempStaffId}/revoke-sessions`,
          {},
          { token: staffAdminToken, expectedStatuses: [200], label: 'POST /api/v1/staff/team/:id/revoke-sessions' }
        );
        apiRequest('DELETE', `${baseUrl}/api/v1/staff/team/${tempStaffId}`, null, {
          token: staffAdminToken,
          expectedStatuses: [200],
          label: 'DELETE /api/v1/staff/team/:id',
        });
      }

      apiRequest('GET', `${baseUrl}/api/v1/staff/activity-logs`, null, {
        token: staffAdminToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/activity-logs',
        validateEnvelope: true,
      });
      const csvRes = apiRequest('GET', `${baseUrl}/api/v1/staff/activity-logs/export`, null, {
        token: staffAdminToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/activity-logs/export',
      });
      check(csvRes, {
        'GET /api/v1/staff/activity-logs/export returns text/csv': (r) =>
          String(r.headers['Content-Type'] || r.headers['content-type'] || '').includes('text/csv'),
      });
    }

    // 7. Staff Assets (requires staff_engineer with backlog:read)
    if (staffEngToken && orgId) {
      const staffAssetRes = apiRequest(
        'POST',
        `${baseUrl}/api/v1/staff/assets`,
        {
          org_id: orgId,
          category: 'feature_proof',
          version_label: 'v1.0.0-k6',
          note: 'K6 staff asset upload',
          skip_notification: 'true',
          file: createPngFile('k6-core-staff.png'),
        },
        {
          token: staffEngToken,
          isMultipart: true,
          expectedStatuses: [201],
          label: 'POST /api/v1/staff/assets',
          validateEnvelope: true,
        }
      );
      const staffAssetId = safeJson(staffAssetRes)?.data?.id;

      apiRequest('GET', `${baseUrl}/api/v1/staff/assets`, null, {
        token: staffEngToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/assets',
        validateEnvelope: true,
      });
      apiRequest('GET', `${baseUrl}/api/v1/staff/assets/summary`, null, {
        token: staffEngToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/assets/summary',
        validateEnvelope: true,
      });

      if (staffAssetId) {
        apiRequest('GET', `${baseUrl}/api/v1/staff/assets/${staffAssetId}/content`, null, {
          token: staffEngToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/staff/assets/:id/content',
        });
        apiRequest('DELETE', `${baseUrl}/api/v1/staff/assets/${staffAssetId}`, null, {
          token: staffEngToken,
          expectedStatuses: [200],
          label: 'DELETE /api/v1/staff/assets/:id',
        });
      }
    }
  } finally {
    logoutUser(baseUrl, clientToken);
  }
}

export function teardown(data) {
  if (data) {
    teardownMultiRoleAuth(data.baseUrl, data.sessions);
  }
}

export const handleSummary = createHandleSummary('e2e-core');

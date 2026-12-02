import {
  getConfig,
  assertMutationAllowed,
  setupMultiRoleAuth,
  teardownMultiRoleAuth,
  registerClient,
  logoutUser,
  apiRequest,
  safeJson,
  createHandleSummary,
} from '../lib/config.js';
import { dummyEmail, dummyWhatsapp, uniqueTag, ymdDateOffset } from '../lib/fixtures.js';

export const options = {
  vus: Number(__ENV.VUS || 1),
  iterations: Number(__ENV.ITERATIONS || 1),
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
  const staffEngToken = data.sessions?.staffEngineer?.token || '';
  const staffAdminToken = data.sessions?.staffAdmin?.token || '';

  const client = registerClient(baseUrl, {
    email: dummyEmail('k6-backlog'),
    password: 'K6BacklogPassword123',
    whatsapp: dummyWhatsapp(201),
    name: 'K6 Backlog Client',
    orgName: `K6 Backlog Org ${uniqueTag('bl')}`,
  });

  const clientToken = client.token;
  const orgId = client.org?.id || '';

  try {
    if (staffAdminToken && orgId) {
      apiRequest(
        'PATCH',
        `${baseUrl}/api/v1/staff/orgs/${orgId}`,
        { active_slot_limit: 2 },
        { token: staffAdminToken, expectedStatuses: [200], label: 'SETUP PATCH /api/v1/staff/orgs/:id (slot=2)' }
      );
    }

    // 1. Client Requests, Reorder, Roadmap, Comments, History
    apiRequest('GET', `${baseUrl}/api/v1/requests/capacity`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/requests/capacity',
      validateEnvelope: true,
    });

    const req1Res = apiRequest(
      'POST',
      `${baseUrl}/api/v1/requests`,
      {
        title: 'K6 Primary Backlog Request',
        description: 'Comprehensive end-to-end backlog test covering roadmap, change requests, and transitions.',
        acceptance_criteria: 'All transitions and roadmap actions return valid responses without 5xx.',
        kind: 'feature',
        priority: 'high',
      },
      { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/requests (#1)', validateEnvelope: true }
    );
    const req1Id = safeJson(req1Res)?.data?.id;

    const req2Res = apiRequest(
      'POST',
      `${baseUrl}/api/v1/requests`,
      {
        title: 'K6 Secondary Request To Cancel',
        description: 'Secondary request created for reorder and client cancellation testing.',
        kind: 'improvement',
        priority: 'normal',
      },
      { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/requests (#2)', validateEnvelope: true }
    );
    const req2Id = safeJson(req2Res)?.data?.id;

    apiRequest('GET', `${baseUrl}/api/v1/requests`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/requests',
      validateEnvelope: true,
    });

    if (req1Id && req2Id) {
      apiRequest(
        'PATCH',
        `${baseUrl}/api/v1/requests/reorder`,
        { ordered_ids: [req2Id, req1Id] },
        { token: clientToken, expectedStatuses: [200], label: 'PATCH /api/v1/requests/reorder', validateEnvelope: true }
      );
    }

    if (req1Id) {
      apiRequest('GET', `${baseUrl}/api/v1/requests/${req1Id}`, null, {
        token: clientToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/requests/:id',
        validateEnvelope: true,
      });
      apiRequest(
        'PATCH',
        `${baseUrl}/api/v1/requests/${req1Id}`,
        { title: 'K6 Primary Backlog Request Edited' },
        { token: clientToken, expectedStatuses: [200], label: 'PATCH /api/v1/requests/:id', validateEnvelope: true }
      );

      // Client roadmap item lifecycle
      const addRmRes = apiRequest(
        'POST',
        `${baseUrl}/api/v1/requests/${req1Id}/roadmap`,
        {
          title: 'Client Feature A',
          description: 'Added by client',
          kind: 'feature',
          start_date: ymdDateOffset(1),
          end_date: ymdDateOffset(3),
        },
        { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/requests/:id/roadmap', validateEnvelope: true }
      );
      const rmItems1 = safeJson(addRmRes)?.data?.roadmap_items || [];
      const item1Id = rmItems1[rmItems1.length - 1]?.id;

      const addRm2Res = apiRequest(
        'POST',
        `${baseUrl}/api/v1/requests/${req1Id}/roadmap`,
        { title: 'Client Feature Temp', kind: 'bug' },
        { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/requests/:id/roadmap (#2)' }
      );
      const rmItems2 = safeJson(addRm2Res)?.data?.roadmap_items || [];
      const item2Id = rmItems2[rmItems2.length - 1]?.id;

      if (item1Id) {
        apiRequest(
          'PATCH',
          `${baseUrl}/api/v1/requests/${req1Id}/roadmap/${item1Id}`,
          { title: 'Client Feature A Updated' },
          { token: clientToken, expectedStatuses: [200], label: 'PATCH /api/v1/requests/:id/roadmap/:itemId' }
        );
      }

      if (item1Id && item2Id) {
        apiRequest(
          'PATCH',
          `${baseUrl}/api/v1/requests/${req1Id}/roadmap`,
          {
            roadmap_items: [
              { id: item1Id, title: 'Client Feature A Updated', kind: 'feature', status: 'queued' },
              { id: item2Id, title: 'Client Feature Temp', kind: 'bug', status: 'queued' },
            ],
          },
          { token: clientToken, expectedStatuses: [200], label: 'PATCH /api/v1/requests/:id/roadmap' }
        );
        apiRequest('DELETE', `${baseUrl}/api/v1/requests/${req1Id}/roadmap/${item2Id}`, null, {
          token: clientToken,
          expectedStatuses: [200],
          label: 'DELETE /api/v1/requests/:id/roadmap/:itemId',
        });
      }

      apiRequest(
        'POST',
        `${baseUrl}/api/v1/requests/${req1Id}/roadmap/read`,
        { item_ids: item1Id ? [item1Id] : [] },
        { token: clientToken, expectedStatuses: [200], label: 'POST /api/v1/requests/:id/roadmap/read' }
      );

      // Client comments & history
      apiRequest(
        'POST',
        `${baseUrl}/api/v1/requests/${req1Id}/comments`,
        { body: 'K6 client comment on request' },
        { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/requests/:id/comments', validateEnvelope: true }
      );
      apiRequest('GET', `${baseUrl}/api/v1/requests/${req1Id}/comments`, null, {
        token: clientToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/requests/:id/comments',
        validateEnvelope: true,
      });
      apiRequest('GET', `${baseUrl}/api/v1/requests/${req1Id}/history`, null, {
        token: clientToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/requests/:id/history',
        validateEnvelope: true,
      });

      // Cancel Req #2 from inbox
      if (req2Id) {
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/requests/${req2Id}/transition`,
          { to_status: 'cancelled', notes: 'Cancelled by k6 client test' },
          { token: clientToken, expectedStatuses: [200], label: 'POST /api/v1/requests/:id/transition (cancel)' }
        );
      }

      // 2. Staff Backlog Lifecycle (requires staff_engineer token)
      if (staffEngToken) {
        apiRequest('GET', `${baseUrl}/api/v1/staff/requests`, null, {
          token: staffEngToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/staff/requests',
          validateEnvelope: true,
        });
        apiRequest('GET', `${baseUrl}/api/v1/staff/orgs/${orgId}/requests`, null, {
          token: staffEngToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/staff/orgs/:id/requests',
          validateEnvelope: true,
        });

        // Explicit RBAC verification for routes requiring backlog:create / backlog:prioritize
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/orgs/${orgId}/requests`,
          {
            title: 'Staff Created Request Check',
            description: 'Verifies exact RBAC behavior for staff_engineer on backlog:create route.',
          },
          { token: staffEngToken, expectedStatuses: [201, 403], label: 'POST /api/v1/staff/orgs/:id/requests (RBAC check)' }
        );
        apiRequest(
          'PATCH',
          `${baseUrl}/api/v1/staff/orgs/${orgId}/requests/reorder`,
          { ordered_ids: [req1Id] },
          { token: staffEngToken, expectedStatuses: [200, 403], label: 'PATCH /api/v1/staff/orgs/:id/requests/reorder (RBAC check)' }
        );

        apiRequest(
          'PATCH',
          `${baseUrl}/api/v1/staff/requests/${req1Id}`,
          {
            estimated_duration: '3 days',
            developer_note: 'Scheduled via k6 staff backlog E2E',
            target_start_date: ymdDateOffset(1),
            target_end_date: ymdDateOffset(4),
          },
          { token: staffEngToken, expectedStatuses: [200], label: 'PATCH /api/v1/staff/requests/:id', validateEnvelope: true }
        );

        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/requests/${req1Id}/confirm-estimate`,
          {
            estimated_duration: '3 days',
            developer_note: 'Confirmed estimate',
            target_start_date: ymdDateOffset(1),
            target_end_date: ymdDateOffset(4),
            auto_plan: true,
          },
          { token: staffEngToken, expectedStatuses: [200], label: 'POST /api/v1/staff/requests/:id/confirm-estimate', validateEnvelope: true }
        );

        // Change requests must run AFTER request leaves inbox (now status = planned)
        const cr1Res = apiRequest(
          'POST',
          `${baseUrl}/api/v1/requests/${req1Id}/change-requests`,
          {
            target_type: 'project',
            action: 'edit',
            proposed_title: 'Proposed Title To Withdraw',
            reason: 'Testing client change request withdrawal flow',
          },
          { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/requests/:id/change-requests (withdraw)', validateEnvelope: true }
        );
        const cr1Id = safeJson(cr1Res)?.data?.id;
        apiRequest('GET', `${baseUrl}/api/v1/requests/${req1Id}/change-requests`, null, {
          token: clientToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/requests/:id/change-requests',
          validateEnvelope: true,
        });
        if (cr1Id) {
          apiRequest('DELETE', `${baseUrl}/api/v1/requests/${req1Id}/change-requests/${cr1Id}`, null, {
            token: clientToken,
            expectedStatuses: [200],
            label: 'DELETE /api/v1/requests/:id/change-requests/:crId',
          });
        }

        const cr2Res = apiRequest(
          'POST',
          `${baseUrl}/api/v1/requests/${req1Id}/change-requests`,
          {
            target_type: 'project',
            action: 'edit',
            proposed_title: 'K6 Approved Request Title',
            reason: 'Testing staff review approval of change request',
          },
          { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/requests/:id/change-requests (for review)' }
        );
        const cr2Id = safeJson(cr2Res)?.data?.id;

        apiRequest('GET', `${baseUrl}/api/v1/staff/change-requests`, null, {
          token: staffEngToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/staff/change-requests',
          validateEnvelope: true,
        });
        if (cr2Id) {
          apiRequest(
            'POST',
            `${baseUrl}/api/v1/staff/change-requests/${cr2Id}/review`,
            { decision: 'approved', review_note: 'Approved by k6 staff engineer' },
            { token: staffEngToken, expectedStatuses: [200], label: 'POST /api/v1/staff/change-requests/:id/review', validateEnvelope: true }
          );
        }

        const staffRmRes = apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/requests/${req1Id}/roadmap`,
          { title: 'Staff Milestone 1', kind: 'feature', start_date: ymdDateOffset(1), end_date: ymdDateOffset(2) },
          { token: staffEngToken, expectedStatuses: [201], label: 'POST /api/v1/staff/requests/:id/roadmap', validateEnvelope: true }
        );
        const staffRmItems = safeJson(staffRmRes)?.data?.roadmap_items || [];
        const staffItemId = staffRmItems[staffRmItems.length - 1]?.id;
        if (staffItemId) {
          apiRequest(
            'PATCH',
            `${baseUrl}/api/v1/staff/requests/${req1Id}/roadmap/${staffItemId}`,
            { status: 'in_progress' },
            { token: staffEngToken, expectedStatuses: [200], label: 'PATCH /api/v1/staff/requests/:id/roadmap/:itemId' }
          );
          apiRequest(
            'PATCH',
            `${baseUrl}/api/v1/staff/requests/${req1Id}/roadmap`,
            { roadmap_items: staffRmItems },
            { token: staffEngToken, expectedStatuses: [200], label: 'PATCH /api/v1/staff/requests/:id/roadmap' }
          );
        }

        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/requests/${req1Id}/comments`,
          { body: 'K6 staff engineer comment', is_internal: false },
          { token: staffEngToken, expectedStatuses: [201], label: 'POST /api/v1/staff/requests/:id/comments', validateEnvelope: true }
        );
        apiRequest('GET', `${baseUrl}/api/v1/staff/requests/${req1Id}/comments`, null, {
          token: staffEngToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/staff/requests/:id/comments',
          validateEnvelope: true,
        });

        // Full status state machine: planned (from auto_plan) -> active -> in_review -> client revision (active) -> in_review -> client accept (done)
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/requests/${req1Id}/transition`,
          { to_status: 'active', notes: 'Starting work' },
          { token: staffEngToken, expectedStatuses: [200], label: 'POST /api/v1/staff/requests/:id/transition (active)' }
        );
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/requests/${req1Id}/transition`,
          { to_status: 'in_review', notes: 'Ready for client review' },
          { token: staffEngToken, expectedStatuses: [200], label: 'POST /api/v1/staff/requests/:id/transition (in_review)' }
        );

        // Client requests revision with notes
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/requests/${req1Id}/transition`,
          { to_status: 'active', notes: 'Please adjust spacing slightly' },
          { token: clientToken, expectedStatuses: [200], label: 'POST /api/v1/requests/:id/transition (revision)' }
        );
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/requests/${req1Id}/transition`,
          { to_status: 'in_review', notes: 'Revision completed' },
          { token: staffEngToken, expectedStatuses: [200], label: 'POST /api/v1/staff/requests/:id/transition (re-review)' }
        );
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/requests/${req1Id}/transition`,
          { to_status: 'done', notes: 'Accepted by client' },
          { token: clientToken, expectedStatuses: [200], label: 'POST /api/v1/requests/:id/transition (done)' }
        );
      }
    }

    // 3. Consultations Lifecycle (Draft -> Submit -> Clarify -> Schedule -> Brief -> Revise -> Brief -> Approve + Direct Cancel)
    apiRequest('GET', `${baseUrl}/api/v1/consultations/quota`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/consultations/quota',
      validateEnvelope: true,
    });

    const draftRes = apiRequest(
      'POST',
      `${baseUrl}/api/v1/consultations/draft`,
      {
        form_schema_version: 'v1',
        current_step: 'problem',
        discovery_answers: { business_problem: 'Manual invoicing slows down operations', desired_outcome: 'Automated portal' },
      },
      { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/consultations/draft', validateEnvelope: true }
    );
    const c1Id = safeJson(draftRes)?.data?.id;

    apiRequest('GET', `${baseUrl}/api/v1/consultations`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/consultations',
      validateEnvelope: true,
    });

    if (c1Id) {
      apiRequest('GET', `${baseUrl}/api/v1/consultations/${c1Id}`, null, {
        token: clientToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/consultations/:id',
        validateEnvelope: true,
      });
      apiRequest(
        'PATCH',
        `${baseUrl}/api/v1/consultations/${c1Id}/draft`,
        {
          form_schema_version: 'v1',
          current_step: 'consent',
          discovery_answers: {
            business_name: 'K6 Discovery Corp',
            industry: 'SaaS',
            contact_name_role: 'K6 Owner - CTO',
            main_problem: 'Manual invoicing slows down operations and tracking',
            expected_outcomes: ['Automated billing & backlog portal'],
            selected_processes: ['billing', 'backlog'],
            consent_brief_usage: true,
            consent_no_secrets: true,
          },
        },
        { token: clientToken, expectedStatuses: [200], label: 'PATCH /api/v1/consultations/:id/draft', validateEnvelope: true }
      );
      apiRequest('POST', `${baseUrl}/api/v1/consultations/${c1Id}/submit`, {}, {
        token: clientToken,
        expectedStatuses: [200],
        label: 'POST /api/v1/consultations/:id/submit',
        validateEnvelope: true,
      });

      if (staffEngToken) {
        apiRequest('GET', `${baseUrl}/api/v1/staff/consultations`, null, {
          token: staffEngToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/staff/consultations',
          validateEnvelope: true,
        });
        apiRequest('GET', `${baseUrl}/api/v1/staff/consultations/${c1Id}`, null, {
          token: staffEngToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/staff/consultations/:id',
          validateEnvelope: true,
        });

        const clarifyRes = apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/consultations/${c1Id}/clarify`,
          { questions: [{ step_key: 'scope', field_key: 'q1', question: 'Berapa jumlah user aktif?', reason: 'Capacity sizing' }] },
          { token: staffEngToken, expectedStatuses: [200], label: 'POST /api/v1/staff/consultations/:id/clarify', validateEnvelope: true }
        );
        const rounds = safeJson(clarifyRes)?.data?.clarification_rounds || [];
        const lastRound = rounds[rounds.length - 1] || {};
        const questions = lastRound.questions || [];
        const qKey = questions[0]?.id || 'q1';

        apiRequest(
          'POST',
          `${baseUrl}/api/v1/consultations/${c1Id}/clarify`,
          { answers: { [qKey]: 'Sekitar 500 pengguna aktif harian' } },
          { token: clientToken, expectedStatuses: [200], label: 'POST /api/v1/consultations/:id/clarify', validateEnvelope: true }
        );

        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/consultations/${c1Id}/schedule`,
          { scheduled_note: 'Scheduled via k6 test' },
          { token: staffEngToken, expectedStatuses: [200], label: 'POST /api/v1/staff/consultations/:id/schedule', validateEnvelope: true }
        );

        const briefPayload = {
          scheduled_note: 'Brief ready',
          brief_title: 'Portal Otomasi Tagihan',
          brief_summary: 'Implementasi portal tagihan otomatis dengan dashboard klien dan antrean request.',
          open_decisions: 'Integrasi gateway pembayaran',
          acceptance_criteria: 'Invoice otomatis terbit dan dapat dibayar.',
          preliminary_estimate: '2 minggu',
          proposed_roadmap: [{ title: 'Setup Modul Billing', kind: 'feature' }],
        };

        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/consultations/${c1Id}/brief`,
          briefPayload,
          { token: staffEngToken, expectedStatuses: [200], label: 'POST /api/v1/staff/consultations/:id/brief (#1)', validateEnvelope: true }
        );

        apiRequest(
          'POST',
          `${baseUrl}/api/v1/consultations/${c1Id}/revise`,
          { note: 'Mohon tambahkan estimasi untuk ekspor laporan PDF' },
          { token: clientToken, expectedStatuses: [200], label: 'POST /api/v1/consultations/:id/revise', validateEnvelope: true }
        );

        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/consultations/${c1Id}/brief`,
          { ...briefPayload, brief_summary: `${briefPayload.brief_summary} Termasuk ekspor PDF.` },
          { token: staffEngToken, expectedStatuses: [200], label: 'POST /api/v1/staff/consultations/:id/brief (#2)' }
        );

        apiRequest('POST', `${baseUrl}/api/v1/consultations/${c1Id}/approve`, {}, {
          token: clientToken,
          expectedStatuses: [200, 201],
          label: 'POST /api/v1/consultations/:id/approve',
          validateEnvelope: true,
        });
      }
    }

    // Direct consultation creation + cancellation
    const c2Res = apiRequest(
      'POST',
      `${baseUrl}/api/v1/consultations`,
      {
        business_problem: 'Butuh konsultasi singkat integrasi SSO perusahaan',
        desired_outcome: 'Login SSO SAML untuk tim internal',
        preferred_mode: 'written',
      },
      { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/consultations', validateEnvelope: true }
    );
    const c2Id = safeJson(c2Res)?.data?.id;
    if (c2Id) {
      apiRequest('POST', `${baseUrl}/api/v1/consultations/${c2Id}/cancel`, {}, {
        token: clientToken,
        expectedStatuses: [200],
        label: 'POST /api/v1/consultations/:id/cancel',
        validateEnvelope: true,
      });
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

export const handleSummary = createHandleSummary('e2e-backlog');

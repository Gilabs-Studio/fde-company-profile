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
import { createPngFile, dummyEmail, dummyWhatsapp, uniqueTag, ymdDateOffset } from '../lib/fixtures.js';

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
  const staffEngToken = data.sessions?.staffEngineer?.token || '';
  const staffAdminToken = data.sessions?.staffAdmin?.token || '';

  // 1. Public Tiers
  apiRequest('GET', `${baseUrl}/api/v1/maintenance/tiers`, null, {
    expectedStatuses: [200],
    label: 'GET /api/v1/maintenance/tiers',
    validateEnvelope: true,
  });

  // 2. Register Client Owner
  const client = registerClient(baseUrl, {
    email: dummyEmail('k6-maint'),
    password: 'K6MaintPassword123',
    whatsapp: dummyWhatsapp(401),
    name: 'K6 Maintenance Client',
    orgName: `K6 Maint Org ${uniqueTag('mnt')}`,
  });

  const clientToken = client.token;
  const orgId = client.org?.id || '';

  try {
    // Client Deploy Request #1 (quote -> approve -> readiness -> activate)
    const dep1Res = apiRequest(
      'POST',
      `${baseUrl}/api/v1/maintenance/deploy-requests`,
      {
        app_name: `K6 Deploy App ${uniqueTag('app')}`,
        hosting_type: 'gilabs',
        requested_tier: 'standard',
        domain: 'k6-test.example.com',
        target_go_live_date: ymdDateOffset(14),
        emergency_contact: dummyWhatsapp(402),
        client_note: 'Deploy lifecycle test via k6',
      },
      { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/maintenance/deploy-requests (#1)', validateEnvelope: true }
    );
    const dep1Id = safeJson(dep1Res)?.data?.id;

    // Client Deploy Request #2 (cancel)
    const dep2Res = apiRequest(
      'POST',
      `${baseUrl}/api/v1/maintenance/deploy-requests`,
      { app_name: 'K6 Deploy To Cancel', hosting_type: 'gilabs', requested_tier: 'basic' },
      { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/maintenance/deploy-requests (#2)' }
    );
    const dep2Id = safeJson(dep2Res)?.data?.id;
    if (dep2Id) {
      apiRequest('POST', `${baseUrl}/api/v1/maintenance/deploy-requests/${dep2Id}/cancel`, {}, {
        token: clientToken,
        expectedStatuses: [200],
        label: 'POST /api/v1/maintenance/deploy-requests/:id/cancel',
      });
    }

    // Client Deploy Request #3 (staff reject)
    const dep3Res = apiRequest(
      'POST',
      `${baseUrl}/api/v1/maintenance/deploy-requests`,
      { app_name: 'K6 Deploy To Reject', hosting_type: 'gilabs', requested_tier: 'basic' },
      { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/maintenance/deploy-requests (#3)' }
    );
    const dep3Id = safeJson(dep3Res)?.data?.id;

    apiRequest('GET', `${baseUrl}/api/v1/maintenance/deploy-requests`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/maintenance/deploy-requests',
      validateEnvelope: true,
    });

    let vps1Id = '';
    let appId = '';

    // 3. Staff Maintenance & VPS Lifecycle
    if (staffEngToken) {
      apiRequest('GET', `${baseUrl}/api/v1/staff/maintenance/summary`, null, {
        token: staffEngToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/maintenance/summary',
        validateEnvelope: true,
      });

      // VPS Servers: Create, List, Update
      const vps1Res = apiRequest(
        'POST',
        `${baseUrl}/api/v1/staff/maintenance/servers`,
        {
          name: `k6-vps-${uniqueTag('v1')}`,
          provider: 'DigitalOcean',
          region: 'sgp1',
          ip_address: '10.10.10.10',
          vcpu: 4,
          ram_gb: 8,
          disk_gb: 160,
          os_info: 'Ubuntu 24.04 LTS',
          monthly_cost_idr: 750000,
          status: 'healthy',
        },
        { token: staffEngToken, expectedStatuses: [201], label: 'POST /api/v1/staff/maintenance/servers (#1)', validateEnvelope: true }
      );
      vps1Id = safeJson(vps1Res)?.data?.id || '';

      apiRequest('GET', `${baseUrl}/api/v1/staff/maintenance/servers`, null, {
        token: staffEngToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/maintenance/servers',
        validateEnvelope: true,
      });

      if (vps1Id) {
        apiRequest(
          'PATCH',
          `${baseUrl}/api/v1/staff/maintenance/servers/${vps1Id}`,
          { notes: 'Updated by k6 E2E' },
          { token: staffEngToken, expectedStatuses: [200], label: 'PATCH /api/v1/staff/maintenance/servers/:id' }
        );
      }

      // Deploy Requests: List, Reject (#3), Quote (#1), Readiness, Activate Guards
      apiRequest('GET', `${baseUrl}/api/v1/staff/maintenance/deploy-requests`, null, {
        token: staffEngToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/maintenance/deploy-requests',
        validateEnvelope: true,
      });

      if (dep3Id) {
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/maintenance/deploy-requests/${dep3Id}/reject`,
          { note: 'Rejected by k6 E2E' },
          { token: staffEngToken, expectedStatuses: [200], label: 'POST /api/v1/staff/maintenance/deploy-requests/:id/reject' }
        );
      }

      if (dep1Id) {
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/maintenance/deploy-requests/${dep1Id}/quote`,
          {
            quoted_tier: 'standard',
            setup_fee_idr: 1500000,
            monthly_price_idr: 3000000,
            included_hours: 8,
            staff_quote_note: 'Penawaran standar via k6',
          },
          { token: staffEngToken, expectedStatuses: [200], label: 'POST /api/v1/staff/maintenance/deploy-requests/:id/quote' }
        );

        const approveRes = apiRequest('POST', `${baseUrl}/api/v1/maintenance/deploy-requests/${dep1Id}/approve`, {}, {
          token: clientToken,
          expectedStatuses: [200],
          label: 'POST /api/v1/maintenance/deploy-requests/:id/approve',
          validateEnvelope: true,
        });
        const quoteInvoiceId = safeJson(approveRes)?.data?.invoice_ref || '';

        // Unready guard check -> 400/409
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/maintenance/deploy-requests/${dep1Id}/activate`,
          { server_id: vps1Id },
          { token: staffEngToken, expectedStatuses: [400, 409], label: 'POST /api/v1/staff/maintenance/deploy-requests/:id/activate (unready guard)' }
        );

        // Complete readiness checklist
        apiRequest(
          'PATCH',
          `${baseUrl}/api/v1/staff/maintenance/deploy-requests/${dep1Id}/readiness`,
          { ready_backup: true, ready_monitoring: true, ready_security: true, ready_docs: true },
          { token: staffEngToken, expectedStatuses: [200], label: 'PATCH /api/v1/staff/maintenance/deploy-requests/:id/readiness' }
        );

        // Unpaid guard check -> 400/402/409
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/maintenance/deploy-requests/${dep1Id}/activate`,
          { server_id: vps1Id },
          { token: staffEngToken, expectedStatuses: [400, 402, 409], label: 'POST /api/v1/staff/maintenance/deploy-requests/:id/activate (unpaid guard)' }
        );

        // If staffAdmin is available and invoice was issued, pay/confirm it and test full activation -> 200
        if (staffAdminToken && quoteInvoiceId) {
          const invDetail = apiRequest('GET', `${baseUrl}/api/v1/billing/invoices/${quoteInvoiceId}`, null, {
            token: clientToken,
            expectedStatuses: [200],
            label: 'GET /api/v1/billing/invoices/:id (deploy quote invoice)',
          });
          const invObj = safeJson(invDetail)?.data || {};
          if (invObj.status === 'draft') {
            apiRequest('POST', `${baseUrl}/api/v1/staff/invoices/${quoteInvoiceId}/send`, {}, {
              token: staffAdminToken,
              expectedStatuses: [200],
              label: 'POST /api/v1/staff/invoices/:id/send (deploy quote)',
            });
          }
          const amount = String(invObj.total_amount || invObj.amount || 4500000);
          const payRes = apiRequest(
            'POST',
            `${baseUrl}/api/v1/billing/invoices/${quoteInvoiceId}/payments`,
            { amount, proof: createPngFile('deploy-proof.png') },
            { token: clientToken, isMultipart: true, expectedStatuses: [201], label: 'POST /api/v1/billing/invoices/:id/payments (deploy quote)' }
          );
          const payId = safeJson(payRes)?.data?.id;
          if (payId) {
            apiRequest('POST', `${baseUrl}/api/v1/staff/payments/${payId}/confirm`, {}, {
              token: staffAdminToken,
              expectedStatuses: [200],
              label: 'POST /api/v1/staff/payments/:id/confirm (deploy quote)',
            });
            apiRequest(
              'POST',
              `${baseUrl}/api/v1/staff/maintenance/deploy-requests/${dep1Id}/activate`,
              {
                server_id: vps1Id,
                app_url: 'https://k6-activated.example.com',
                stack: 'Go + Next.js',
                current_version: 'v1.0.0',
              },
              { token: staffEngToken, expectedStatuses: [200], label: 'POST /api/v1/staff/maintenance/deploy-requests/:id/activate (live)', validateEnvelope: true }
            );
          }
        }
      }

      // Managed Apps CRUD + Updates + Tickets
      const createAppRes = apiRequest(
        'POST',
        `${baseUrl}/api/v1/staff/maintenance/apps`,
        {
          org_id: orgId,
          server_id: vps1Id,
          name: `K6 Managed App ${uniqueTag('app')}`,
          app_url: 'https://k6-app.example.com',
          stack: 'Go + Next.js',
          hosting_type: 'gilabs',
          tier: 'standard',
          current_version: 'v1.0.0',
          latest_version: 'v1.0.0',
          health_status: 'healthy',
          uptime_status: 'up',
        },
        { token: staffEngToken, expectedStatuses: [201], label: 'POST /api/v1/staff/maintenance/apps', validateEnvelope: true }
      );
      appId = safeJson(createAppRes)?.data?.id || '';

      apiRequest('GET', `${baseUrl}/api/v1/staff/maintenance/apps`, null, {
        token: staffEngToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/maintenance/apps',
        validateEnvelope: true,
      });

      if (appId) {
        apiRequest('GET', `${baseUrl}/api/v1/staff/maintenance/apps/${appId}`, null, {
          token: staffEngToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/staff/maintenance/apps/:id',
          validateEnvelope: true,
        });
        apiRequest(
          'PATCH',
          `${baseUrl}/api/v1/staff/maintenance/apps/${appId}`,
          { latest_version: 'v1.0.1', notes: 'Updated via k6' },
          { token: staffEngToken, expectedStatuses: [200], label: 'PATCH /api/v1/staff/maintenance/apps/:id' }
        );
        apiRequest(
          'POST',
          `${baseUrl}/api/v1/staff/maintenance/apps/${appId}/updates`,
          { kind: 'security', version_label: 'v1.0.1', summary: 'Applied security patch via k6 E2E' },
          { token: staffEngToken, expectedStatuses: [201], label: 'POST /api/v1/staff/maintenance/apps/:id/updates', validateEnvelope: true }
        );
        apiRequest('GET', `${baseUrl}/api/v1/staff/maintenance/apps/${appId}/updates`, null, {
          token: staffEngToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/staff/maintenance/apps/:id/updates',
          validateEnvelope: true,
        });

        // Client Apps, Updates & Tickets
        apiRequest('GET', `${baseUrl}/api/v1/maintenance/summary`, null, {
          token: clientToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/maintenance/summary',
          validateEnvelope: true,
        });
        apiRequest('GET', `${baseUrl}/api/v1/maintenance/apps`, null, {
          token: clientToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/maintenance/apps',
          validateEnvelope: true,
        });
        apiRequest('GET', `${baseUrl}/api/v1/maintenance/apps/${appId}`, null, {
          token: clientToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/maintenance/apps/:id',
          validateEnvelope: true,
        });
        apiRequest('GET', `${baseUrl}/api/v1/maintenance/apps/${appId}/updates`, null, {
          token: clientToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/maintenance/apps/:id/updates',
          validateEnvelope: true,
        });

        const tRes = apiRequest(
          'POST',
          `${baseUrl}/api/v1/maintenance/apps/${appId}/tickets`,
          { kind: 'bug', title: 'K6 Support Ticket', description: 'Testing support ticket creation and staff resolution' },
          { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/maintenance/apps/:id/tickets', validateEnvelope: true }
        );
        const ticketId = safeJson(tRes)?.data?.id;

        apiRequest('GET', `${baseUrl}/api/v1/maintenance/apps/${appId}/tickets`, null, {
          token: clientToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/maintenance/apps/:id/tickets',
          validateEnvelope: true,
        });

        apiRequest('GET', `${baseUrl}/api/v1/staff/maintenance/tickets`, null, {
          token: staffEngToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/staff/maintenance/tickets',
          validateEnvelope: true,
        });
        if (ticketId) {
          apiRequest(
            'POST',
            `${baseUrl}/api/v1/staff/maintenance/tickets/${ticketId}/resolve`,
            { kind: 'bugfix', version_label: 'v1.0.2', summary: 'Resolved by k6 E2E' },
            { token: staffEngToken, expectedStatuses: [200], label: 'POST /api/v1/staff/maintenance/tickets/:id/resolve' }
          );
        }

        // In-use VPS delete guard
        if (vps1Id) {
          apiRequest('DELETE', `${baseUrl}/api/v1/staff/maintenance/servers/${vps1Id}`, null, {
            token: staffEngToken,
            expectedStatuses: [400, 409],
            label: 'DELETE /api/v1/staff/maintenance/servers/:id (in-use guard)',
          });
        }
      }

      // Unused VPS create & clean delete
      const vps2Res = apiRequest(
        'POST',
        `${baseUrl}/api/v1/staff/maintenance/servers`,
        { name: `k6-vps-unused-${uniqueTag('v2')}`, provider: 'Hetzner', region: 'sin', vcpu: 2, ram_gb: 4, disk_gb: 80 },
        { token: staffEngToken, expectedStatuses: [201], label: 'POST /api/v1/staff/maintenance/servers (#2 unused)' }
      );
      const vps2Id = safeJson(vps2Res)?.data?.id;
      if (vps2Id) {
        apiRequest('DELETE', `${baseUrl}/api/v1/staff/maintenance/servers/${vps2Id}`, null, {
          token: staffEngToken,
          expectedStatuses: [200],
          label: 'DELETE /api/v1/staff/maintenance/servers/:id (unused)',
        });
      }
    }

    // 4. Workspace Live Chat (HTTP + Staff)
    apiRequest('GET', `${baseUrl}/api/v1/workspace/threads`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/workspace/threads',
      validateEnvelope: true,
    });
    apiRequest(
      'POST',
      `${baseUrl}/api/v1/workspace/messages`,
      { channel: 'general', body: 'Hello from k6 client workspace E2E' },
      { token: clientToken, expectedStatuses: [201], label: 'POST /api/v1/workspace/messages', validateEnvelope: true }
    );
    const wsClientMsgs = apiRequest('GET', `${baseUrl}/api/v1/workspace/messages`, null, {
      token: clientToken,
      expectedStatuses: [200],
      label: 'GET /api/v1/workspace/messages',
      validateEnvelope: true,
    });
    const lastMsgId = safeJson(wsClientMsgs)?.data?.[0]?.id || '';

    if (staffEngToken && orgId) {
      apiRequest('GET', `${baseUrl}/api/v1/staff/workspace/orgs`, null, {
        token: staffEngToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/workspace/orgs',
        validateEnvelope: true,
      });
      apiRequest('GET', `${baseUrl}/api/v1/staff/workspace/threads?org_id=${encodeURIComponent(orgId)}`, null, {
        token: staffEngToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/workspace/threads',
        validateEnvelope: true,
      });
      apiRequest('GET', `${baseUrl}/api/v1/staff/workspace/messages?org_id=${encodeURIComponent(orgId)}`, null, {
        token: staffEngToken,
        expectedStatuses: [200],
        label: 'GET /api/v1/staff/workspace/messages',
        validateEnvelope: true,
      });
      apiRequest(
        'POST',
        `${baseUrl}/api/v1/staff/workspace/messages?org_id=${encodeURIComponent(orgId)}`,
        { channel: 'general', body: 'Reply from k6 staff engineer' },
        { token: staffEngToken, expectedStatuses: [201], label: 'POST /api/v1/staff/workspace/messages', validateEnvelope: true }
      );
      if (lastMsgId) {
        apiRequest('GET', `${baseUrl}/api/v1/workspace/messages?after_id=${encodeURIComponent(lastMsgId)}`, null, {
          token: clientToken,
          expectedStatuses: [200],
          label: 'GET /api/v1/workspace/messages?after_id=...',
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

export const handleSummary = createHandleSummary('e2e-maintenance-workspace');

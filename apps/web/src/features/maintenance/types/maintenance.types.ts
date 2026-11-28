export type HostingType = 'gilabs' | 'client';
export type MaintenanceTier = 'static' | 'basic' | 'standard' | 'business' | 'critical';
export type AppHealthStatus = 'healthy' | 'attention' | 'incident' | 'maintenance';
export type AppUptimeStatus = 'up' | 'degraded' | 'down' | 'unknown';
export type AppLifecycleStatus = 'active' | 'paused' | 'archived';
export type ServerStatus = 'healthy' | 'warning' | 'maintenance' | 'offline';
export type DeployRequestStatus =
  | 'requested'
  | 'quoted'
  | 'approved'
  | 'live'
  | 'rejected'
  | 'cancelled';
export type UpdateLogKind =
  | 'feature'
  | 'improvement'
  | 'bugfix'
  | 'security'
  | 'version'
  | 'backup'
  | 'ssl'
  | 'incident';

export type AppTicketKind = 'bug' | 'improvement';
export type AppTicketStatus = 'open' | 'resolved';

export interface TicketAttachment {
  asset_id: string;
  name: string;
  mime_type: string;
  size_bytes: number;
}

export interface AppTicket {
  id: string;
  org_id: string;
  app_id: string;
  app_name_snapshot: string;
  org_name_snapshot: string;
  kind: AppTicketKind;
  title: string;
  description: string;
  attachments: TicketAttachment[];
  status: AppTicketStatus;
  reporter_name: string;
  resolved_by_name?: string;
  resolution_note?: string;
  resolved_update_log_id?: string;
  resolved_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateAppTicketPayload {
  kind: AppTicketKind;
  title: string;
  description?: string;
  attachments?: TicketAttachment[];
}

export interface ResolveAppTicketPayload {
  kind?: UpdateLogKind;
  version_label?: string;
  summary: string;
}

export interface ResolveAppTicketResult {
  ticket: AppTicket;
  update_log: UpdateLog;
}

export interface TierSpec {
  code: MaintenanceTier;
  tier_label: string;
  name: string;
  billing_cycle: 'yearly' | 'monthly';
  min_monthly_idr: number;
  max_monthly_idr: number;
  is_open_ended_max?: boolean;
  default_monthly_idr: number;
  default_setup_idr: number;
  included_hours: number;
  hours_label: string;
  examples: string;
  summary: string;
  features: string[];
}

export interface ComplexityAssessment {
  module_level: '1_2' | '3_5' | '6_plus';
  integration_level: 'none' | '1_2' | '3_plus';
  sensitive_data: boolean;
  user_scale: 'small' | 'medium' | 'large';
  uptime_need: 'standard' | 'extended' | 'high';
  score?: number;
  recommended_tier?: MaintenanceTier;
  recommended_monthly_idr?: number;
}

export interface UpdateLog {
  id: string;
  org_id: string;
  app_id: string;
  kind: UpdateLogKind;
  version_label: string;
  summary: string;
  actor_name: string;
  created_at: string;
}

export interface ClientApp {
  id: string;
  org_id: string;
  request_ref?: string;
  request_title_snapshot?: string;
  name: string;
  logo_url?: string;
  app_url?: string;
  hosting_type: HostingType;
  tier: MaintenanceTier;
  monthly_price_idr: number;
  third_party_cost_idr: number;
  included_hours: number;
  used_hours: number;
  current_version: string;
  health_status: AppHealthStatus;
  uptime_status: AppUptimeStatus;
  security_updates_month: number;
  last_security_update_at?: string | null;
  last_deployed_at?: string | null;
  ssl_expires_at?: string | null;
  domain_expires_at?: string | null;
  status: AppLifecycleStatus;
  recent_updates: UpdateLog[];
  created_at: string;
  updated_at: string;
}

export interface StaffApp extends ClientApp {
  org_name_snapshot: string;
  server_id: string;
  server_name?: string;
  server_ip?: string;
  repo_url: string;
  stack: string;
  latest_version: string;
  last_backup_at?: string | null;
  notes: string;
}

export interface ClientDeployRequest {
  id: string;
  org_id: string;
  request_ref?: string;
  request_title_snapshot?: string;
  app_name: string;
  hosting_type: HostingType;
  requested_tier?: MaintenanceTier;
  requested_spec?: string;
  domain?: string;
  target_go_live_date?: string | null;
  emergency_contact?: string;
  client_note?: string;
  quoted_tier?: MaintenanceTier | '';
  setup_fee_idr: number;
  monthly_price_idr: number;
  third_party_est_idr: number;
  included_hours: number;
  staff_quote_note?: string;
  quoted_at?: string | null;
  quoted_by_name?: string;
  approved_at?: string | null;
  invoice_ref?: string;
  invoice_number_snapshot?: string;
  invoice_status?: string;
  app_id?: string;
  status: DeployRequestStatus;
  created_at: string;
  updated_at: string;
}

export interface StaffDeployRequest extends ClientDeployRequest {
  org_name_snapshot: string;
  assessment: ComplexityAssessment;
  ready_backup: boolean;
  ready_monitoring: boolean;
  ready_security: boolean;
  ready_docs: boolean;
  server_id?: string;
  server_name?: string;
}

export interface ServerHostedAppBrief {
  id: string;
  name: string;
  org_name: string;
  health_status: AppHealthStatus;
}

export interface ServerItem {
  id: string;
  name: string;
  provider: string;
  region: string;
  ip_address: string;
  vcpu: number;
  ram_gb: number;
  disk_gb: number;
  os_info: string;
  monthly_cost_idr: number;
  status: ServerStatus;
  notes: string;
  apps_count: number;
  hosted_apps: ServerHostedAppBrief[];
  created_at: string;
  updated_at: string;
}

export interface ClientMaintenanceSummary {
  active_apps_count: number;
  quoted_requests_count: number;
  pending_requests_count: number;
}

export interface StaffMaintenanceSummary {
  total_apps: number;
  healthy_apps: number;
  attention_apps: number;
  pending_deploy_count: number;
  total_servers: number;
  healthy_servers: number;
}

export interface CreateDeployRequestPayload {
  request_ref?: string;
  request_title_snapshot?: string;
  app_name: string;
  hosting_type: HostingType;
  requested_tier?: MaintenanceTier;
  requested_spec?: string;
  domain?: string;
  target_go_live_date?: string;
  emergency_contact?: string;
  client_note?: string;
}

export interface SubmitDeployQuotePayload {
  assessment: ComplexityAssessment;
  ready_backup?: boolean;
  ready_monitoring?: boolean;
  ready_security?: boolean;
  ready_docs?: boolean;
  quoted_tier: MaintenanceTier;
  setup_fee_idr: number;
  monthly_price_idr: number;
  third_party_est_idr: number;
  included_hours: number;
  staff_quote_note?: string;
}

export interface ActivateDeployPayload {
  server_id?: string;
  app_url?: string;
  repo_url?: string;
  stack?: string;
  current_version?: string;
  ssl_expires_at?: string;
  domain_expires_at?: string;
  notes?: string;
}

export interface ApproveDeployResult {
  deploy_request: ClientDeployRequest;
  invoice_id?: string;
  invoice_number?: string;
  payment_url?: string;
}

export interface CreateStaffAppPayload {
  org_id: string;
  server_id?: string;
  name: string;
  logo_url?: string;
  app_url?: string;
  repo_url?: string;
  stack?: string;
  hosting_type: HostingType;
  tier: MaintenanceTier;
  monthly_price_idr?: number;
  third_party_cost_idr?: number;
  included_hours?: number;
  current_version?: string;
  latest_version?: string;
  health_status?: AppHealthStatus;
  uptime_status?: AppUptimeStatus;
  ssl_expires_at?: string;
  domain_expires_at?: string;
  notes?: string;
}

export interface UpdateStaffAppPayload {
  server_id?: string;
  name?: string;
  logo_url?: string;
  app_url?: string;
  repo_url?: string;
  stack?: string;
  hosting_type?: HostingType;
  tier?: MaintenanceTier;
  monthly_price_idr?: number;
  third_party_cost_idr?: number;
  included_hours?: number;
  used_hours?: number;
  current_version?: string;
  latest_version?: string;
  health_status?: AppHealthStatus;
  uptime_status?: AppUptimeStatus;
  ssl_expires_at?: string;
  domain_expires_at?: string;
  status?: AppLifecycleStatus;
  notes?: string;
}

export interface CreateUpdateLogPayload {
  kind: UpdateLogKind;
  version_label?: string;
  summary: string;
}

export interface SaveServerPayload {
  name: string;
  provider?: string;
  region?: string;
  ip_address?: string;
  vcpu: number;
  ram_gb: number;
  disk_gb: number;
  os_info?: string;
  monthly_cost_idr: number;
  status: ServerStatus;
  notes?: string;
}

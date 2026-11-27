export interface UpdateProfileRequest {
  name: string;
  whatsapp?: string;
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}

export interface UpdateOrgRequest {
  name: string;
}

export interface OrganizationData {
  id: string;
  name: string;
  slug: string;
  status: "active" | "suspended";
  active_slot_limit: number;
}

export interface NotificationPreference {
  key: string;
  label: string;
  description?: string;
  enabled: boolean;
  locked?: boolean;
  is_security?: boolean;
}

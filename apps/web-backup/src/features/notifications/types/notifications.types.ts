export interface NotificationPreference {
  key: string;
  label: string;
  description: string;
  category: string;
  enabled: boolean;
  is_security: boolean;
}

export interface NotificationPrefsResponse {
  preferences: NotificationPreference[];
}

export interface UpdatePreferenceRequest {
  key: string;
  enabled: boolean;
}

export interface UpdatePreferenceResponse {
  message: string;
  preferences: NotificationPreference[];
}

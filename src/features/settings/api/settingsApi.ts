import type { UpdateUserProfileInput, UserPreferences, UserSettings } from '@/entities/user/types';
import { apiEndpoints } from '@/services/api/endpoints';
import { apiRequest } from '@/services/api/httpClient';

export function getSettings(): Promise<UserSettings> {
  return apiRequest<UserSettings>(apiEndpoints.settings);
}

export function updateProfile(input: UpdateUserProfileInput): Promise<UserSettings> {
  return apiRequest<UserSettings>(apiEndpoints.settingsProfile, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function updatePreferences(input: UserPreferences): Promise<UserSettings> {
  return apiRequest<UserSettings>(apiEndpoints.settingsPreferences, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

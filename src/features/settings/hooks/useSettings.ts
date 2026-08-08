import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import type {
  InterfaceDensity,
  UpdateUserProfileInput,
  UserPreferences,
  UserSettings,
} from '@/entities/user/types';
import {
  getSettings,
  updatePreferences,
  updateProfile,
} from '@/features/settings/api/settingsApi';
import type { ApiError } from '@/services/api/httpClient';

export const settingsQueryKey = ['settings'] as const;
const settingsMutationScope = { id: 'settings' } as const;

function applyDensity(density: InterfaceDensity) {
  document.documentElement.dataset.density = density;
}

export function useSettings() {
  const query = useQuery<UserSettings, ApiError>({
    queryKey: settingsQueryKey,
    queryFn: getSettings,
  });
  const density = query.data?.preferences.density;

  useEffect(() => {
    if (density) applyDensity(density);
  }, [density]);

  return query;
}

function useSettingsMutation<TInput>(
  mutationFn: (input: TInput) => Promise<UserSettings>,
) {
  const queryClient = useQueryClient();

  return useMutation<UserSettings, ApiError, TInput>({
    mutationFn,
    scope: settingsMutationScope,
    onMutate: async () => {
      await queryClient.cancelQueries({ exact: true, queryKey: settingsQueryKey });
    },
    onSuccess: (settings) => {
      queryClient.setQueryData(settingsQueryKey, settings);
      applyDensity(settings.preferences.density);
    },
  });
}

export function useUpdateProfile() {
  return useSettingsMutation<UpdateUserProfileInput>(updateProfile);
}

export function useUpdatePreferences() {
  return useSettingsMutation<UserPreferences>(updatePreferences);
}

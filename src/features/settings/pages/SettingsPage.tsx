import { AppearanceSettings } from '@/features/settings/components/AppearanceSettings';
import { PreferencesSettingsForm } from '@/features/settings/components/PreferencesSettingsForm';
import { ProfileSettingsForm } from '@/features/settings/components/ProfileSettingsForm';
import {
  SettingsError,
  SettingsSkeleton,
} from '@/features/settings/components/SettingsStates';
import {
  useSettings,
  useUpdatePreferences,
  useUpdateProfile,
} from '@/features/settings/hooks/useSettings';
import { PageHeader } from '@/shared/ui/PageHeader';

export function SettingsPage() {
  const settingsQuery = useSettings();
  const profileMutation = useUpdateProfile();
  const preferencesMutation = useUpdatePreferences();

  return (
    <>
      <PageHeader
        title="Configuracion"
        description="Administra tu perfil, apariencia y preferencias."
      />

      <div className="mt-6 grid min-w-0 gap-6 lg:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,64rem)]">
        <nav aria-label="Secciones de configuracion" className="min-w-0 lg:self-start">
          <div className="flex min-w-0 gap-1 overflow-x-auto border-b border-border pb-2 lg:flex-col lg:overflow-visible lg:border-b-0 lg:border-r lg:pb-0 lg:pr-4">
            <a
              className="shrink-0 rounded px-3 py-2 text-sm font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/30"
              href="#appearance-settings"
            >
              Apariencia
            </a>
            <a
              className="shrink-0 rounded px-3 py-2 text-sm font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/30"
              href="#profile-settings"
            >
              Perfil
            </a>
            <a
              className="shrink-0 rounded px-3 py-2 text-sm font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/30"
              href="#preferences-settings"
            >
              Preferencias
            </a>
          </div>
        </nav>

        <div className="min-w-0 space-y-6">
          <div className="scroll-mt-24" id="appearance-settings">
            <AppearanceSettings />
          </div>

          {!settingsQuery.data && settingsQuery.isPending ? <SettingsSkeleton /> : null}

          {!settingsQuery.data && settingsQuery.isError ? (
            <SettingsError onRetry={() => void settingsQuery.refetch()} />
          ) : null}

          {settingsQuery.data ? (
            <>
              <div className="scroll-mt-24 space-y-3" id="profile-settings">
                <ProfileSettingsForm
                  apiError={profileMutation.error ?? undefined}
                  isPending={profileMutation.isPending}
                  onSubmit={(values) => profileMutation.mutate(values)}
                  profile={settingsQuery.data.profile}
                />
                {profileMutation.isSuccess ? (
                  <p className="text-sm text-success" role="status">
                    Perfil actualizado
                  </p>
                ) : null}
              </div>

              <div className="scroll-mt-24 space-y-3" id="preferences-settings">
                <PreferencesSettingsForm
                  apiError={preferencesMutation.error ?? undefined}
                  isPending={preferencesMutation.isPending}
                  onSubmit={(values) => preferencesMutation.mutate(values)}
                  preferences={settingsQuery.data.preferences}
                />
                {preferencesMutation.isSuccess ? (
                  <p className="text-sm text-success" role="status">
                    Preferencias actualizadas
                  </p>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}

import { useId } from 'react';

import { useTheme } from '@/features/settings/theme/theme';
import type { ResolvedTheme, ThemePreference } from '@/features/settings/theme/theme';
import { Card, CardContent, CardHeader, CardTitle, SegmentedControl } from '@/shared/ui';

const themeOptions: { label: string; value: ThemePreference }[] = [
  { label: 'Claro', value: 'light' },
  { label: 'Oscuro', value: 'dark' },
  { label: 'Sistema', value: 'system' },
];

const resolvedThemeLabels: Record<ResolvedTheme, string> = {
  dark: 'Oscuro',
  light: 'Claro',
};

export function AppearanceSettings() {
  const id = useId();
  const { resolvedTheme, setTheme, theme } = useTheme();

  return (
    <Card aria-labelledby={`${id}-title`}>
      <CardHeader>
        <CardTitle id={`${id}-title`}>Apariencia</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm font-medium text-foreground">Tema</p>
        <SegmentedControl
          ariaLabel="Tema"
          className="mt-3 max-w-full"
          onChange={setTheme}
          options={themeOptions}
          value={theme}
        />
        <p aria-live="polite" className="mt-3 text-xs text-muted-foreground">
          Tema aplicado: {resolvedThemeLabels[resolvedTheme]}
        </p>
      </CardContent>
    </Card>
  );
}

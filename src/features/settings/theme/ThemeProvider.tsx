import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';

import {
  readStoredTheme,
  resolveTheme,
  ThemeContext,
  writeStoredTheme,
} from './theme';
import type { ThemePreference } from './theme';

const colorSchemeMediaQuery = '(prefers-color-scheme: dark)';

function getSystemPrefersDark() {
  return window.matchMedia(colorSchemeMediaQuery).matches;
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const [theme, setThemePreference] = useState<ThemePreference>(readStoredTheme);
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    theme === 'system' && getSystemPrefersDark(),
  );
  const resolvedTheme = resolveTheme(theme, systemPrefersDark);

  useEffect(() => {
    const root = document.documentElement;
    const previousTheme = root.getAttribute('data-theme');
    const previousColorScheme = root.style.getPropertyValue('color-scheme');
    const previousColorSchemePriority = root.style.getPropertyPriority('color-scheme');

    root.dataset.theme = resolvedTheme;
    root.style.colorScheme = resolvedTheme;

    return () => {
      if (previousTheme === null) {
        root.removeAttribute('data-theme');
      } else {
        root.setAttribute('data-theme', previousTheme);
      }

      if (previousColorScheme) {
        root.style.setProperty(
          'color-scheme',
          previousColorScheme,
          previousColorSchemePriority,
        );
      } else {
        root.style.removeProperty('color-scheme');
      }
    };
  }, [resolvedTheme]);

  useEffect(() => {
    if (theme !== 'system') {
      return;
    }

    const mediaQuery = window.matchMedia(colorSchemeMediaQuery);
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches);
    };

    setSystemPrefersDark(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, [theme]);

  const setTheme = useCallback((nextTheme: ThemePreference) => {
    if (nextTheme === 'system') {
      setSystemPrefersDark(getSystemPrefersDark());
    }

    setThemePreference(nextTheme);
    writeStoredTheme(nextTheme);
  }, []);

  const value = useMemo(
    () => ({ resolvedTheme, setTheme, theme }),
    [resolvedTheme, setTheme, theme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

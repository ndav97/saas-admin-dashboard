import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ThemeProvider } from './ThemeProvider';
import { readStoredTheme, resolveTheme, useTheme } from './theme';

type ChangeListener = (event: MediaQueryListEvent) => void;

type FakeMediaQueryList = {
  matches: boolean;
  addEventListener: ReturnType<typeof vi.fn>;
  removeEventListener: ReturnType<typeof vi.fn>;
  emit: (matches: boolean) => void;
};

function createMediaQueryList(matches: boolean): FakeMediaQueryList {
  let changeListener: ChangeListener | undefined;

  const mediaQuery = {
    matches,
    addEventListener: vi.fn((event: string, listener: EventListenerOrEventListenerObject | null) => {
      if (event === 'change' && typeof listener === 'function') {
        changeListener = listener;
      }
    }),
    removeEventListener: vi.fn((event: string, listener: EventListenerOrEventListenerObject | null) => {
      if (event === 'change' && listener === changeListener) {
        changeListener = undefined;
      }
    }),
    emit(nextMatches: boolean) {
      mediaQuery.matches = nextMatches;
      changeListener?.({ matches: nextMatches } as MediaQueryListEvent);
    },
  };

  return mediaQuery;
}

function ThemeControls() {
  const { resolvedTheme, setTheme, theme } = useTheme();

  return (
    <>
      <output data-testid="theme">{theme}</output>
      <output data-testid="resolved-theme">{resolvedTheme}</output>
      <button type="button" onClick={() => setTheme('light')}>
        Claro
      </button>
      <button type="button" onClick={() => setTheme('dark')}>
        Oscuro
      </button>
      <button type="button" onClick={() => setTheme('system')}>
        Sistema
      </button>
    </>
  );
}

describe('ThemeProvider', () => {
  let mediaQuery: FakeMediaQueryList;

  beforeEach(() => {
    mediaQuery = createMediaQueryList(false);
    vi.stubGlobal('matchMedia', vi.fn(() => mediaQuery as unknown as MediaQueryList));
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.style.removeProperty('color-scheme');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('defaults to system and immediately applies the resolved light theme', () => {
    render(
      <ThemeProvider>
        <ThemeControls />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('theme')).toHaveTextContent('system');
    expect(screen.getByTestId('resolved-theme')).toHaveTextContent('light');
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    expect(document.documentElement.style.colorScheme).toBe('light');
  });

  it.each(['light', 'dark', 'system'] as const)(
    'reads the valid %s preference from device-local storage',
    (storedTheme) => {
      localStorage.setItem('nimbus-theme', storedTheme);

      expect(readStoredTheme()).toBe(storedTheme);
    },
  );

  it('falls back to system when device-local storage contains an invalid preference', () => {
    localStorage.setItem('nimbus-theme', 'midnight');

    expect(readStoredTheme()).toBe('system');
  });

  it('renders with the system fallback when device-local storage cannot be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage unavailable.', 'SecurityError');
    });

    render(
      <ThemeProvider>
        <ThemeControls />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('theme')).toHaveTextContent('system');
    expect(screen.getByTestId('resolved-theme')).toHaveTextContent('light');
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('resolves a system preference from the device color scheme', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('persists and immediately applies a selected preference', async () => {
    const user = userEvent.setup();

    render(
      <ThemeProvider>
        <ThemeControls />
      </ThemeProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Oscuro' }));

    expect(screen.getByTestId('theme')).toHaveTextContent('dark');
    expect(screen.getByTestId('resolved-theme')).toHaveTextContent('dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(localStorage.getItem('nimbus-theme')).toBe('dark');
  });

  it('applies a selected preference when device-local storage cannot be written', async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage unavailable.', 'SecurityError');
    });

    render(
      <ThemeProvider>
        <ThemeControls />
      </ThemeProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Oscuro' }));

    expect(screen.getByTestId('theme')).toHaveTextContent('dark');
    expect(screen.getByTestId('resolved-theme')).toHaveTextContent('dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
  });

  it('restores the prior root theme state on unmount', () => {
    const root = document.documentElement;
    root.setAttribute('data-theme', 'legacy');
    root.style.colorScheme = 'only light';

    const { unmount } = render(
      <ThemeProvider>
        <ThemeControls />
      </ThemeProvider>,
    );

    unmount();

    expect(root).toHaveAttribute('data-theme', 'legacy');
    expect(root.style.colorScheme).toBe('only light');
  });

  it('reacts to system color-scheme changes and removes its listener on unmount', () => {
    const { unmount } = render(
      <ThemeProvider>
        <ThemeControls />
      </ThemeProvider>,
    );

    expect(mediaQuery.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));

    act(() => {
      mediaQuery.emit(true);
    });

    expect(screen.getByTestId('resolved-theme')).toHaveTextContent('dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');

    unmount();

    expect(mediaQuery.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('does not subscribe to device changes when an explicit preference is stored', () => {
    localStorage.setItem('nimbus-theme', 'dark');

    render(
      <ThemeProvider>
        <ThemeControls />
      </ThemeProvider>,
    );

    expect(mediaQuery.addEventListener).not.toHaveBeenCalled();
  });

  it('throws an explicit error when useTheme is called outside the provider', () => {
    function MissingProviderConsumer() {
      useTheme();

      return null;
    }

    expect(() => render(<MissingProviderConsumer />)).toThrow(
      'useTheme must be used within a ThemeProvider.',
    );
  });
});

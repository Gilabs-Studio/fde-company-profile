import * as React from 'react';

export type Theme = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'gilabs_theme_preference';

export function getStoredTheme(): Theme {
  if (typeof window === 'undefined') return 'system';
  try {
    return (window.localStorage?.getItem(STORAGE_KEY) as Theme) || 'system';
  } catch {
    return 'system';
  }
}

export function applyTheme(theme: Theme) {
  if (typeof window === 'undefined') return;

  const root = document.documentElement;
  if (theme === 'system') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', theme);
  }
}

export function useTheme() {
  const [theme, setThemeState] = React.useState<Theme>(getStoredTheme);

  const setTheme = React.useCallback((newTheme: Theme) => {
    setThemeState(newTheme);
    try {
      window.localStorage?.setItem(STORAGE_KEY, newTheme);
    } catch {}
    applyTheme(newTheme);
  }, []);

  React.useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return { theme, setTheme };
}

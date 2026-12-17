import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'shopflow.theme';

function readStoredTheme(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    // Storage can be unavailable (private mode); fall back to light.
    return 'light';
  }
}

/** Light/dark theme applied as `data-theme` on <html>, remembered per browser. */
export function useTheme(): { theme: Theme; toggle: () => void } {
  const [theme, setTheme] = useState<Theme>(readStoredTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Not persisting the choice is acceptable.
    }
  }, [theme]);

  return {
    theme,
    toggle: () => {
      setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
    },
  };
}

import { useEffect, useState } from 'react';
import {
  readThemePreference,
  resolveDark,
  THEME_COLORS,
  type ThemePreference,
  themeStorage,
  writeThemePreference,
} from '../utils/theme';
import { useMediaQuery } from './useMediaQuery';

/**
 * System / light / dark. Applies the `.dark` class, `color-scheme` and the `theme-color` metas
 * (both of them: with an explicit choice the media-qualified one would be wrong).
 */
export function useTheme() {
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const [preference, setPreferenceState] = useState<ThemePreference>(() =>
    readThemePreference(themeStorage(), window.matchMedia('(prefers-color-scheme: dark)').matches),
  );
  const dark = resolveDark(preference, systemDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', dark);
    root.style.colorScheme = dark ? 'dark' : 'light';
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      meta.content = dark ? THEME_COLORS.dark : THEME_COLORS.light;
    }
  }, [dark]);

  const setPreference = (next: ThemePreference) => {
    setPreferenceState(next);
    writeThemePreference(next, themeStorage());
  };

  return { preference, setPreference, dark };
}

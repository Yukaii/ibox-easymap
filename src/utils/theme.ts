/**
 * Theme preference. `localStorage.theme` holds an explicit choice ('light' | 'dark'); no key means
 * follow the system. The inline script in index.html applies the same rule before first paint, so
 * keep the two in sync.
 *
 * Until Dec 2026 the app wrote `localStorage.darkMode` on every load, which froze whatever the
 * system theme was on the first visit. `migrateLegacyDarkMode` keeps that value only when it
 * disagrees with the current system theme (so it must have been picked by hand) and drops it
 * otherwise.
 */

export type ThemePreference = 'system' | 'light' | 'dark';
export const THEME_PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];

/** Matches the canvas colour in each theme, so the browser chrome and status bar blend in. */
export const THEME_COLORS = { light: '#ffffff', dark: '#000000' } as const;

const THEME_KEY = 'theme';
const LEGACY_KEY = 'darkMode';

type ThemeStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function migrateLegacyDarkMode(legacy: string | null, systemDark: boolean): ThemePreference {
  if (legacy !== 'true' && legacy !== 'false') return 'system';
  const savedDark = legacy === 'true';
  if (savedDark === systemDark) return 'system';
  return savedDark ? 'dark' : 'light';
}

export function readThemePreference(storage: ThemeStorage, systemDark: boolean): ThemePreference {
  try {
    const saved = storage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    const legacy = storage.getItem(LEGACY_KEY);
    if (legacy === null) return 'system';
    const migrated = migrateLegacyDarkMode(legacy, systemDark);
    storage.removeItem(LEGACY_KEY);
    if (migrated !== 'system') storage.setItem(THEME_KEY, migrated);
    return migrated;
  } catch {
    return 'system';
  }
}

export function writeThemePreference(preference: ThemePreference, storage: ThemeStorage): void {
  try {
    if (preference === 'system') storage.removeItem(THEME_KEY);
    else storage.setItem(THEME_KEY, preference);
    storage.removeItem(LEGACY_KEY);
  } catch {
    // Private mode: the choice lasts for this visit only
  }
}

export const resolveDark = (preference: ThemePreference, systemDark: boolean) =>
  preference === 'system' ? systemDark : preference === 'dark';

const noStorage: ThemeStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

/** localStorage, or a no-op when the browser blocks it (some in-app browsers and iframes throw on access). */
export function themeStorage(): ThemeStorage {
  try {
    return window.localStorage;
  } catch {
    return noStorage;
  }
}

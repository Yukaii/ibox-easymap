import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { LOCALE_HTML_LANG, localeFromNavigator, parseLocaleTag, type Locale } from './locales';
import { en } from './messages/en';
import { type Messages, zhTW } from './messages/zh-TW';

export type { Locale } from './locales';
export type { Messages } from './messages/zh-TW';

// zh-TW and en are bundled (the primary locale and the global fallback, so English browsers don't
// wait on a round trip before first render); the others load on demand.
const LOADERS: Record<Exclude<Locale, 'zh-TW' | 'en'>, () => Promise<Messages>> = {
  id: () => import('./messages/id').then((m) => m.id),
  vi: () => import('./messages/vi').then((m) => m.vi),
  th: () => import('./messages/th').then((m) => m.th),
  fil: () => import('./messages/fil').then((m) => m.fil),
  ja: () => import('./messages/ja').then((m) => m.ja),
  ko: () => import('./messages/ko').then((m) => m.ko),
};

const loaded: Partial<Record<Locale, Messages>> = { 'zh-TW': zhTW, en };
const pending: Partial<Record<Locale, Promise<Messages>>> = {};

export function hasLoadedMessages(locale: Locale): boolean {
  return loaded[locale] !== undefined;
}

/** Cached messages for `locale`, or zh-TW's until they've loaded. */
export function getLoadedMessages(locale: Locale): Messages {
  return loaded[locale] ?? zhTW;
}

/** Loads and caches the messages for `locale`. */
export function loadMessages(locale: Locale): Promise<Messages> {
  const cached = loaded[locale];
  if (cached) return Promise.resolve(cached);
  const inflight = pending[locale];
  if (inflight) return inflight;
  const promise = LOADERS[locale as Exclude<Locale, 'zh-TW' | 'en'>]().then(
    (messages) => {
      loaded[locale] = messages;
      delete pending[locale];
      return messages;
    },
    (error: unknown) => {
      delete pending[locale];
      throw error;
    },
  );
  pending[locale] = promise;
  return promise;
}

const STORAGE_KEY = 'locale';

/** Search engine crawlers render with an English browser; they get the Chinese page the site ranks with. */
const CRAWLER = /bot|crawl|spider|slurp|bingpreview|mediapartners/i;

/**
 * The app's language: `?lang=` (shared links), then the saved choice, then the browser's
 * languages, then zh-TW. `?lang=` isn't saved, so following a link doesn't change the visitor's
 * own setting. Crawlers get zh-TW unless a link names a language.
 */
export function detectAppLocale(
  search: string,
  saved: string | null,
  navigatorLanguages: readonly string[] = [],
  navigatorLanguage?: string,
  userAgent = '',
): Locale {
  const fromLink = parseLocaleTag(new URLSearchParams(search).get('lang'));
  if (fromLink) return fromLink;
  if (CRAWLER.test(userAgent)) return 'zh-TW';
  return parseLocaleTag(saved) ?? localeFromNavigator(navigatorLanguages, navigatorLanguage) ?? 'zh-TW';
}

/** index.html's (Chinese, search-ranked) title, restored when switching back to zh-TW. */
const ORIGINAL_TITLE = typeof document === 'undefined' ? '' : document.title;

export function readSavedLocale(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeSavedLocale(next: Locale): void {
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Private mode: the choice lasts for this visit only
  }
}

/** `<html lang>`, the title and the meta description follow the language. */
function applyDocumentLanguage(locale: Locale, messages: Messages): void {
  document.documentElement.lang = LOCALE_HTML_LANG[locale];
  document.title = locale === 'zh-TW' ? ORIGINAL_TITLE : messages.documentTitle;
  document.querySelector('meta[name="description"]')?.setAttribute('content', messages.description);
}

interface I18nValue {
  locale: Locale;
  t: Messages;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nValue>({ locale: 'zh-TW', t: zhTW, setLocale: () => {} });

export function I18nProvider({ children, initialLocale }: { children: ReactNode; initialLocale?: Locale }) {
  const [locale, setLocaleState] = useState<Locale>(
    () =>
      initialLocale ??
      detectAppLocale(window.location.search, readSavedLocale(), navigator.languages, navigator.language, navigator.userAgent),
  );
  const [messages, setMessages] = useState<Messages>(() => getLoadedMessages(locale));
  const requestRef = useRef(0);

  // The first locale may need loading (a saved or browser choice of ja, ko…)
  useEffect(() => {
    if (hasLoadedMessages(locale)) return;
    let cancelled = false;
    loadMessages(locale).then(
      (loadedMessages) => {
        if (!cancelled) setMessages(loadedMessages);
      },
      (error: unknown) => console.warn(`Failed to load locale ${locale}:`, error),
    );
    return () => {
      cancelled = true;
    };
  }, [locale]);

  useEffect(() => {
    applyDocumentLanguage(locale, messages);
  }, [locale, messages]);

  const setLocale = (next: Locale) => {
    writeSavedLocale(next);
    const id = ++requestRef.current;
    loadMessages(next).then(
      (loadedMessages) => {
        if (requestRef.current !== id) return;
        setMessages(loadedMessages);
        setLocaleState(next);
      },
      (error: unknown) => console.warn(`Failed to load locale ${next}:`, error),
    );
  };

  return <I18nContext.Provider value={{ locale, t: messages, setLocale }}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}

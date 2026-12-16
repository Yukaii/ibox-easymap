/** Supported app languages. zh-TW is the source; many of Taiwan's migrant workers read id/vi/th/fil. */
export type Locale = 'zh-TW' | 'en' | 'id' | 'vi' | 'th' | 'fil' | 'ja' | 'ko';

export const SUPPORTED_LOCALES: readonly Locale[] = ['zh-TW', 'en', 'id', 'vi', 'th', 'fil', 'ja', 'ko'] as const;

export const LOCALE_LABELS: Record<Locale, { short: string; native: string }> = {
  'zh-TW': { short: '繁體中文', native: '繁體中文' },
  en: { short: 'English', native: 'English' },
  id: { short: 'Indonesia', native: 'Bahasa Indonesia' },
  vi: { short: 'Tiếng Việt', native: 'Tiếng Việt' },
  th: { short: 'ภาษาไทย', native: 'ภาษาไทย' },
  fil: { short: 'Filipino', native: 'Filipino' },
  ja: { short: '日本語', native: '日本語' },
  ko: { short: '한국어', native: '한국어' },
};

export const LOCALE_HTML_LANG: Record<Locale, string> = {
  'zh-TW': 'zh-Hant-TW',
  en: 'en',
  id: 'id',
  vi: 'vi',
  th: 'th',
  fil: 'fil',
  ja: 'ja',
  ko: 'ko',
};

/**
 * Normalize a BCP-47 tag or short alias to one of the supported locales, or null.
 */
export function parseLocaleTag(raw: string | null | undefined): Locale | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase().replace(/_/g, '-');
  if (!normalized) return null;
  if (normalized === 'zh-tw' || normalized === 'zh-hant' || normalized === 'zh-hant-tw' || normalized === 'zh' || normalized === 'tw') {
    return 'zh-TW';
  }
  if (normalized.startsWith('zh-')) return 'zh-TW';
  if (normalized === 'en' || normalized.startsWith('en-')) return 'en';
  // Legacy Android WebViews still send `in` (old ISO 639-1 code for Indonesian)
  if (normalized === 'id' || normalized === 'in' || normalized.startsWith('id-') || normalized.startsWith('in-')) return 'id';
  if (normalized === 'vi' || normalized === 'vn' || normalized.startsWith('vi-')) return 'vi';
  if (normalized === 'th' || normalized.startsWith('th-')) return 'th';
  if (normalized === 'fil' || normalized === 'tl' || normalized === 'ph' || normalized.startsWith('fil-') || normalized.startsWith('tl-')) {
    return 'fil';
  }
  if (normalized === 'ja' || normalized === 'jp' || normalized.startsWith('ja-')) return 'ja';
  if (normalized === 'ko' || normalized === 'kr' || normalized.startsWith('ko-')) return 'ko';
  return null;
}

/** The first browser language we support, or null. */
export function localeFromNavigator(languages: readonly string[] = [], language?: string): Locale | null {
  const candidates = languages.length > 0 ? languages : language ? [language] : [];
  for (const tag of candidates) {
    const matched = parseLocaleTag(tag);
    if (matched) return matched;
  }
  return null;
}

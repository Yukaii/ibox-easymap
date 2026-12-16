import { expect, test } from 'bun:test';
import { getSizeLabel, KNOWN_SIZE_KEYS, sizeName } from '../utils/boxSize';
import { THEME_PREFERENCES } from '../utils/theme';
import { formatDistance, formatMinutesAgo } from './format';
import { detectAppLocale, getLoadedMessages, hasLoadedMessages, loadMessages, type Messages } from './index';
import { LOCALE_LABELS, parseLocaleTag, SUPPORTED_LOCALES } from './locales';

test('every locale loads, and zh-TW and en are bundled', async () => {
  expect(hasLoadedMessages('zh-TW')).toBe(true);
  expect(hasLoadedMessages('en')).toBe(true);
  for (const locale of SUPPORTED_LOCALES) {
    const t = await loadMessages(locale);
    expect(getLoadedMessages(locale)).toBe(t);
    expect(LOCALE_LABELS[locale].native).toBeTruthy();
  }
});

/** Every string leaf of the messages, so an empty translation is caught (functions are called). */
function leaves(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value === 'function') return [[path, String((value as (...args: unknown[]) => unknown)(3, 7))]];
  return Object.entries(value as object).flatMap(([key, child]) => leaves(child, `${path}.${key}`));
}

test('no locale leaves a message empty (except zh-TW, whose translation note is for other locales)', async () => {
  for (const locale of SUPPORTED_LOCALES) {
    const t = await loadMessages(locale);
    for (const [path, text] of leaves(t)) {
      if (locale === 'zh-TW' && path === '.about.translation') continue;
      expect({ locale, path, text: text.trim() }).not.toEqual({ locale, path, text: '' });
    }
  }
});

test('every locale names every locker size and theme; zh-TW uses Chunghwa Post’s names', async () => {
  for (const locale of SUPPORTED_LOCALES) {
    const t: Messages = await loadMessages(locale);
    for (const key of KNOWN_SIZE_KEYS) expect(t.sizes[key]).toBeTruthy();
    for (const theme of THEME_PREFERENCES) expect(t.menu.themes[theme]).toBeTruthy();
  }
  const zh = await loadMessages('zh-TW');
  for (const key of KNOWN_SIZE_KEYS) {
    const [Width, High, Deep] = key.split('x').map(Number) as [number, number, number];
    expect(sizeName({ Width, High, Deep }, zh.sizes)).toBe(getSizeLabel({ Width, High, Deep })!);
  }
  expect(sizeName({ Width: 1, High: 2, Deep: 3 }, zh.sizes)).toBeUndefined();
  expect(zh.generation(4)).toBe('四代櫃');
  expect((await loadMessages('en')).generation(4)).toBe('Gen 4');
});

test('detectAppLocale: link, then saved choice, then browser, then zh-TW', () => {
  expect(detectAppLocale('ja', 'en', ['ko-KR'])).toBe('ja');
  expect(detectAppLocale('tl', null, [])).toBe('fil');
  expect(detectAppLocale(null, 'en', ['ko-KR'])).toBe('en');
  expect(detectAppLocale(null, null, ['fr-FR', 'vi-VN'])).toBe('vi');
  expect(detectAppLocale(null, null, ['in-ID'])).toBe('id');
  expect(detectAppLocale(null, null, ['zh-CN'])).toBe('zh-TW');
  expect(detectAppLocale(null, null, [], 'en-US')).toBe('en');
  expect(detectAppLocale('nonsense', 'nonsense', ['fr-FR'])).toBe('zh-TW');
});

test('crawlers get the Chinese page unless a link names a language', () => {
  const googlebot = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
  expect(detectAppLocale(null, null, ['en-US'], 'en-US', googlebot)).toBe('zh-TW');
  expect(detectAppLocale('en', null, ['en-US'], 'en-US', googlebot)).toBe('en');
});

test('parseLocaleTag folds aliases', () => {
  expect(parseLocaleTag('zh-Hant-TW')).toBe('zh-TW');
  expect(parseLocaleTag('ko_KR')).toBe('ko');
  expect(parseLocaleTag('jp')).toBe('ja');
  expect(parseLocaleTag('de')).toBeNull();
});

test('distances and relative times use the locale’s own units', () => {
  expect(formatDistance(83, 'en')).toBe('80 m');
  expect(formatDistance(1234, 'en')).toBe('1.2 km');
  expect(formatDistance(23_456, 'en')).toBe('23 km');
  expect(formatDistance(83, 'zh-TW')).toMatch(/^80\s?公尺$/);
  expect(formatDistance(1234, 'id')).toBe('1,2 km');
  expect(formatMinutesAgo(3, 'en')).toBe('3 minutes ago');
  expect(formatMinutesAgo(130, 'en')).toBe('2 hours ago');
  expect(formatMinutesAgo(3, 'zh-TW')).toMatch(/^3\s?分鐘前$/);
});

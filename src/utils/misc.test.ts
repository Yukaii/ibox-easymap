import { describe, expect, test } from 'bun:test';
import { shortName } from './box';
import type { LngLat } from './geo';
import { appleDirectionsUrl, boxShareUrl, googleDirectionsUrl, isApplePlatform, takeLinkParams } from './links';
import { readSelectedBox, writeSelectedBox } from './selection';
import { releaseVelocity, rubberBand, settleSnap } from './sheet';
import { migrateLegacyDarkMode, readThemePreference, resolveDark, writeThemePreference } from './theme';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

test('shortName drops the ｉ郵箱 suffix but never empties the name', () => {
  expect(shortName('臺北永春郵局ｉ郵箱')).toBe('臺北永春郵局');
  expect(shortName('桃園 i郵箱')).toBe('桃園');
  expect(shortName('ｉ郵箱')).toBe('ｉ郵箱');
});

describe('links', () => {
  const at: LngLat = [121.5654, 25.0339];
  test('directions links put latitude first', () => {
    expect(googleDirectionsUrl(at)).toBe('https://www.google.com/maps/dir/?api=1&destination=25.0339,121.5654');
    expect(appleDirectionsUrl(at, '永春')).toBe('https://maps.apple.com/?daddr=25.0339%2C121.5654&q=%E6%B0%B8%E6%98%A5');
  });
  test('isApplePlatform', () => {
    expect(isApplePlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe(true);
    expect(isApplePlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe(true);
    expect(isApplePlatform('Mozilla/5.0 (Linux; Android 15; Pixel 9)')).toBe(false);
  });
  test('boxShareUrl keeps only ?box=, plus ?lang= when the sharer chose one', () => {
    expect(boxShareUrl('https://ibox.yukai.dev/?utm_source=x#map', '210')).toBe('https://ibox.yukai.dev/?box=210');
    expect(boxShareUrl('https://ibox.yukai.dev/?lang=ja', '210', null)).toBe('https://ibox.yukai.dev/?box=210');
    expect(boxShareUrl('https://ibox.yukai.dev/', '210', 'en')).toBe('https://ibox.yukai.dev/?box=210&lang=en');
  });
  test('takeLinkParams reads the id and language and strips them, keeping other parameters', () => {
    expect(takeLinkParams('https://ibox.yukai.dev/?box=210&lang=ko&utm_source=x')).toEqual({
      boxId: '210',
      lang: 'ko',
      cleanUrl: 'https://ibox.yukai.dev/?utm_source=x',
    });
    expect(takeLinkParams('https://ibox.yukai.dev/?box=').boxId).toBeNull();
    expect(takeLinkParams('https://ibox.yukai.dev/')).toEqual({ boxId: null, lang: null, cleanUrl: 'https://ibox.yukai.dev/' });
  });
});

test('selection round-trips through storage', () => {
  const storage = memoryStorage();
  writeSelectedBox('210', storage);
  expect(readSelectedBox(storage)).toBe('210');
  writeSelectedBox(null, storage);
  expect(readSelectedBox(storage)).toBeNull();
  expect(readSelectedBox(null)).toBeNull();
});

describe('settleSnap', () => {
  const heights = [150, 400, 750];
  test('a slow release settles on the nearest snap', () => {
    expect(settleSnap(heights, 260, 0, 0)).toBe(0);
    expect(settleSnap(heights, 300, 0, 0)).toBe(1);
  });
  test('velocity is projected ahead', () => {
    // 250 + 0.8 * 200 = 410 → half
    expect(settleSnap(heights, 250, 0.8, 0)).toBe(1);
  });
  test('a short flick still moves one snap', () => {
    expect(settleSnap(heights, 410, 0.5, 1)).toBe(2);
    expect(settleSnap(heights, 390, -0.5, 1)).toBe(0);
  });
  test('never leaves the range', () => {
    expect(settleSnap(heights, 760, 3, 2)).toBe(2);
    expect(settleSnap(heights, 140, -3, 0)).toBe(0);
  });
});

test('rubberBand resists past the ends only', () => {
  expect(rubberBand(300, 150, 750)).toBe(300);
  expect(rubberBand(90, 150, 750)).toBe(130);
  expect(rubberBand(780, 150, 750)).toBe(760);
});

test('releaseVelocity uses the recent window', () => {
  const samples = [
    { t: 0, y: 0 },
    { t: 500, y: 10 },
    { t: 550, y: 60 },
    { t: 600, y: 110 },
  ];
  expect(releaseVelocity(samples)).toBe(1);
  expect(releaseVelocity([{ t: 0, y: 0 }])).toBe(0);
});

describe('theme', () => {
  test('a legacy value that matches the system was never a choice', () => {
    expect(migrateLegacyDarkMode('true', true)).toBe('system');
    expect(migrateLegacyDarkMode('true', false)).toBe('dark');
    expect(migrateLegacyDarkMode('false', true)).toBe('light');
    expect(migrateLegacyDarkMode('junk', true)).toBe('system');
  });
  test('reading migrates and removes the legacy key', () => {
    const storage = memoryStorage({ darkMode: 'true' });
    expect(readThemePreference(storage, false)).toBe('dark');
    expect([...storage.data]).toEqual([['theme', 'dark']]);
  });
  test('system removes the key', () => {
    const storage = memoryStorage({ theme: 'dark' });
    writeThemePreference('system', storage);
    expect(storage.data.size).toBe(0);
    expect(readThemePreference(storage, true)).toBe('system');
  });
  test('resolveDark', () => {
    expect(resolveDark('system', true)).toBe(true);
    expect(resolveDark('light', true)).toBe(false);
  });
});

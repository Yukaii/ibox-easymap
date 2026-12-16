import { expect, test } from 'bun:test';
import { SUPPORTED_LOCALES } from '../i18n/locales';
import { en } from '../i18n/messages/en';
import { fil } from '../i18n/messages/fil';
import { id } from '../i18n/messages/id';
import { ja } from '../i18n/messages/ja';
import { ko } from '../i18n/messages/ko';
import { th } from '../i18n/messages/th';
import { vi } from '../i18n/messages/vi';
import { zhTW } from '../i18n/messages/zh-TW';
import { mapLibreLocale } from './mapLocale';

const all = { 'zh-TW': zhTW, en, id, vi, th, fil, ja, ko };

test('covers the strings of the controls the map shows', () => {
  const keys = Object.keys(mapLibreLocale(en.map));
  for (const key of ['Map.Title', 'NavigationControl.ZoomIn', 'NavigationControl.ZoomOut', 'AttributionControl.ToggleAttribution']) {
    expect(keys).toContain(key);
  }
});

test('every locale fills every string, and only English reads like MapLibre’s defaults', () => {
  expect(Object.keys(all).sort()).toEqual([...SUPPORTED_LOCALES].sort());
  for (const [locale, messages] of Object.entries(all)) {
    const table = mapLibreLocale(messages.map);
    for (const value of Object.values(table)) expect(value.trim().length).toBeGreaterThan(0);
    if (locale !== 'en') expect(table['NavigationControl.ZoomIn']).not.toBe('Zoom in');
  }
});

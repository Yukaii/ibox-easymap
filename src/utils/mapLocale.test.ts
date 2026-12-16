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

/**
 * Every string MapLibre's built-in controls read, for the controls this app shows or may show:
 * NavigationControl (zoom in/out, compass), GeolocateControl, AttributionControl, and the canvas.
 * FullscreenControl, ScaleControl, TerrainControl and GlobeControl aren't used.
 */
const CONTROL_KEYS = [
  'Map.Title',
  'NavigationControl.ZoomIn',
  'NavigationControl.ZoomOut',
  'NavigationControl.ResetBearing',
  'GeolocateControl.FindMyLocation',
  'GeolocateControl.LocationNotAvailable',
  'AttributionControl.ToggleAttribution',
  'AttributionControl.MapFeedback',
];

test('covers every built-in control string the map uses', () => {
  expect(Object.keys(mapLibreLocale(en.map)).sort()).toEqual([...CONTROL_KEYS].sort());
});

test('every locale fills every string, and none but English is left in English', () => {
  expect(Object.keys(all).sort()).toEqual([...SUPPORTED_LOCALES].sort());
  const english = mapLibreLocale(en.map);
  for (const [locale, messages] of Object.entries(all)) {
    const table = mapLibreLocale(messages.map);
    for (const key of CONTROL_KEYS) {
      expect(table[key]?.trim().length ?? 0).toBeGreaterThan(0);
      if (locale !== 'en') expect([locale, key, table[key]]).not.toEqual([locale, key, english[key]]);
    }
  }
});

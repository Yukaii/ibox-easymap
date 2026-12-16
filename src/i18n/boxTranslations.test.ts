import { expect, test } from 'bun:test';
import type { IBoxBoxLocation } from '../types';
import { areaText, type BoxTranslations, boxText, searchableBoxText, shortBoxText, usesEnglishBoxData } from './boxTranslations';

const box = {
  ADMId: '1000',
  ADMName: '南港玉成國小停車場ｉ郵箱',
  ADMLocation: '停車場1號出口右側牆面',
  AllAddress: '臺北市南港區昆陽街23號',
  country: '臺北市',
  city: '南港區',
} satisfies Partial<IBoxBoxLocation>;

const translations: BoxTranslations = {
  counties: { 臺北市: 'Taipei City' },
  districts: { 臺北市南港區: 'Nangang Dist.' },
  boxes: { 1000: { name: 'Nangang Yucheng Elementary School Parking Lot i-Box', address: 'No. 23, Kunyang St., Nangang Dist., Taipei City' } },
};

test('zh-TW shows the Chinese as it is', () => {
  expect(boxText(box, 'name', 'zh-TW', translations)).toEqual({ text: box.ADMName });
});

test('en and the other locales show the English with the Chinese underneath', () => {
  for (const locale of ['en', 'ko', 'id', 'vi', 'th', 'fil'] as const) {
    expect(usesEnglishBoxData(locale)).toBe(true);
    expect(boxText(box, 'name', locale, translations)).toEqual({ text: 'Nangang Yucheng Elementary School Parking Lot i-Box', original: box.ADMName });
  }
  expect(boxText(box, 'district', 'en', translations)).toEqual({ text: 'Nangang Dist.', original: '南港區' });
});

test('untranslated fields (and fields before the file loads) stay Chinese, marked as such', () => {
  expect(boxText(box, 'location', 'en', translations)).toEqual({ text: box.ADMLocation, lang: 'zh-Hant-TW' });
  expect(boxText(box, 'name', 'en', null)).toEqual({ text: box.ADMName, lang: 'zh-Hant-TW' });
});

test('ja shows the Chinese in Japanese kanji forms', () => {
  expect(usesEnglishBoxData('ja')).toBe(false);
  expect(boxText(box, 'address', 'ja', translations)).toEqual({ text: '台北市南港区昆陽街23号', lang: 'ja' });
});

test('area names: all English, or all Chinese', () => {
  expect(areaText({ county: '臺北市', district: '南港區' }, 'en', translations)).toEqual({ text: 'Nangang Dist., Taipei City', original: '臺北市南港區' });
  expect(areaText({ county: '臺北市' }, 'en', translations)).toEqual({ text: 'Taipei City', original: '臺北市' });
  expect(areaText({ county: '臺北市', district: '信義區' }, 'en', translations)).toEqual({ text: '臺北市信義區', lang: 'zh-Hant-TW' });
  expect(areaText({ county: '臺北市', district: '南港區' }, 'ja', translations).text).toBe('台北市南港区');
});

test('short names drop ｉ郵箱 and i-Box', () => {
  expect(shortBoxText(boxText(box, 'name', 'en', translations))).toEqual({
    text: 'Nangang Yucheng Elementary School Parking Lot',
    original: '南港玉成國小停車場',
  });
});

test('search text has every form', () => {
  const text = searchableBoxText(box, translations);
  expect(text).toContain('kunyang st.');
  expect(text).toContain('南港玉成國小');
  expect(text).toContain('南港区');
});

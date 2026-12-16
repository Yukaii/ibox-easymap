import type { IBoxBoxLocation } from '../types';
import { shortName } from '../utils/box';
import { type Area, areaLabel } from '../utils/search';
import { toJapaneseKanji } from './jpKanji';
import type { Locale } from './locales';

/**
 * English for the box data, written at build time by scripts/data/translate-boxes.ts to
 * /i18n/boxes.en.json. Anything missing stays Chinese: there is no machine translation.
 */
export interface BoxTranslations {
  /** 臺北市 → Taipei City */
  counties: Record<string, string>;
  /** County + district (臺北市南港區) → Nangang Dist. */
  districts: Record<string, string>;
  /** By ADMId: name (… i-Box), on-site location, and full address. */
  boxes: Record<string, { name?: string; location?: string; address?: string }>;
}

export const BOX_TRANSLATIONS_URL = '/i18n/boxes.en.json';

/** A piece of box data as shown: the main text, and the Chinese original underneath when translated. */
export interface BoxText {
  text: string;
  /** The Chinese original, shown smaller under a translation. */
  original?: string;
  /** Language of `text` when it isn't the page's: Chinese left untranslated, or Japanese kanji. */
  lang?: string;
}

export type BoxField = 'name' | 'location' | 'address' | 'county' | 'district';

/** Whether a locale shows the English box data (romanised names with the Chinese underneath). */
export const usesEnglishBoxData = (locale: Locale) => locale !== 'zh-TW' && locale !== 'ja';

let request: Promise<BoxTranslations | null> | null = null;

/** Fetches the translations once; null if the file is missing (e.g. dev without dump-data). */
export function loadBoxTranslations(): Promise<BoxTranslations | null> {
  request ??= fetch(BOX_TRANSLATIONS_URL)
    .then((response) => (response.ok ? (response.json() as Promise<BoxTranslations>) : null))
    .catch(() => null);
  return request;
}

type TranslatableBox = Pick<IBoxBoxLocation, 'ADMId' | 'ADMName' | 'ADMLocation' | 'AllAddress' | 'country' | 'city'>;

function chineseOf(box: TranslatableBox, field: BoxField): string {
  switch (field) {
    case 'name':
      return box.ADMName;
    case 'location':
      return box.ADMLocation;
    case 'address':
      return box.AllAddress;
    case 'county':
      return box.country;
    case 'district':
      return box.city;
  }
}

function englishOf(box: TranslatableBox, field: BoxField, translations: BoxTranslations): string | undefined {
  switch (field) {
    case 'county':
      return translations.counties[box.country];
    case 'district':
      return translations.districts[box.country + box.city];
    default:
      return translations.boxes[box.ADMId]?.[field];
  }
}

/**
 * What to show for a box field in a locale:
 * - zh-TW: the Chinese.
 * - ja: the Chinese in Japanese kanji forms (臺→台, 區→区, 號→号), which Japanese readers know.
 * - other locales: the English when known, with the Chinese underneath; otherwise the Chinese.
 */
export function boxText(
  box: TranslatableBox,
  field: BoxField,
  locale: Locale,
  translations: BoxTranslations | null | undefined,
): BoxText {
  const chinese = chineseOf(box, field) ?? '';
  if (!chinese || locale === 'zh-TW') return { text: chinese };
  if (locale === 'ja') return { text: toJapaneseKanji(chinese), lang: 'ja' };
  const english = translations ? englishOf(box, field, translations) : undefined;
  return english ? { text: english, original: chinese } : { text: chinese, lang: 'zh-Hant-TW' };
}

/** "Xinyi Dist., Taipei City" (original 臺北市信義區), all Chinese unless every part is translated. */
export function areaText(area: Area, locale: Locale, translations: BoxTranslations | null | undefined): BoxText {
  const chinese = areaLabel(area);
  if (locale === 'zh-TW') return { text: chinese };
  if (locale === 'ja') return { text: toJapaneseKanji(chinese), lang: 'ja' };
  const county = translations?.counties[area.county];
  const district = area.district === undefined ? '' : translations?.districts[area.county + area.district];
  if (county && district !== undefined) return { text: district ? `${district}, ${county}` : county, original: chinese };
  return { text: chinese, lang: 'zh-Hant-TW' };
}

/** A name without its trailing ｉ郵箱 / i-Box, for lists (the heading already says what they are). */
export function shortBoxText(value: BoxText): BoxText {
  return { ...value, text: shortName(value.text), original: value.original && shortName(value.original) };
}

/**
 * Search text for a box in every form a visitor might type: Chinese, English and Japanese kanji,
 * lower-cased. Phase B's search matches against this.
 */
export function searchableBoxText(box: TranslatableBox, translations: BoxTranslations | null | undefined): string {
  const fields: BoxField[] = ['name', 'county', 'district', 'address', 'location'];
  const chinese = fields.map((field) => chineseOf(box, field) ?? '');
  const english = translations ? fields.map((field) => englishOf(box, field, translations) ?? '') : [];
  const kanji = chinese.map(toJapaneseKanji);
  return [...chinese, ...english, ...kanji].join(' ').toLowerCase();
}

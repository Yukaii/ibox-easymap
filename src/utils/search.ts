import type { BoxTranslations } from '../i18n/boxTranslations';
import { toJapaneseKanji } from '../i18n/jpKanji';
import type { IBoxBoxLocation } from '../types';

/**
 * Folds the ways people type the same place: full-width letters and digits (ｉ, ５段), 台/臺,
 * letter case, spaces, and apostrophes in romanised names (Da’an, Da'an, Daan). Applied to both
 * the query and the box text.
 */
export function normalize(text: string): string {
  return text.normalize('NFKC').replace(/台/g, '臺').replace(/['’`]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

type Translations = BoxTranslations | null | undefined;

/** Haystacks per translations file (or none), so loading the English doesn't need a cache flush */
const NONE = {};
const haystacks = new WeakMap<object, WeakMap<IBoxBoxLocation, string>>();

function haystackOf(box: IBoxBoxLocation, translations: Translations): string {
  const key = translations ?? NONE;
  let perBox = haystacks.get(key);
  if (!perBox) {
    perBox = new WeakMap();
    haystacks.set(key, perBox);
  }
  let text = perBox.get(box);
  if (text === undefined) {
    const chinese = [box.ADMName, box.ADMLocation, box.country, box.city, box.address, box.AllAddress, box.zip].join(' ');
    const english = translations
      ? [translations.boxes[box.ADMId]?.name, translations.boxes[box.ADMId]?.location, translations.boxes[box.ADMId]?.address, translations.districts[box.country + box.city], translations.counties[box.country]].join(' ')
      : '';
    // Japanese visitors may type 区/号 for 區/號
    text = normalize(`${chinese} ${toJapaneseKanji(chinese)} ${english}`);
    perBox.set(box, text);
  }
  return text;
}

/** True when every word of the query appears in the box's name, place or address (Chinese, English or kanji). */
export function matchesQuery(box: IBoxBoxLocation, query: string, translations?: Translations): boolean {
  const terms = normalize(query).split(' ').filter(Boolean);
  if (terms.length === 0) return true;
  const text = haystackOf(box, translations);
  return terms.every(term => text.includes(term));
}

/** A county (縣市) or a district (鄉鎮市區) within one, which scopes the list and the map. */
export interface Area {
  county: string;
  district?: string;
}

export const areaLabel = (area: Area) => `${area.county}${area.district ?? ''}`;
export const areaKey = (area: Area) => `${area.county}/${area.district ?? ''}`;

export function inArea(box: IBoxBoxLocation, area: Area): boolean {
  return box.country === area.county && (area.district === undefined || box.city === area.district);
}

export interface AreaSuggestion {
  area: Area;
  count: number;
}

/** Area names without spaces or punctuation: "Xinyi Dist., Taipei City" → "xinyidisttaipeicity". */
const compact = (text: string) => normalize(text).replace(/[\s.,]/g, '');
const AREA_TYPES = /\b(?:Dist|Township|City|County)\b\.?/g;
/** An English area name with and without its type words, so "xinyi taipei" finds it too. */
const englishForms = (english: string) => (english ? [compact(english), compact(english.replace(AREA_TYPES, ''))] : []);

/**
 * Counties and districts whose name contains the query ("信義" → 臺北市信義區, 基隆市信義區;
 * "臺北" → 臺北市; "臺北市信義" → 臺北市信義區; with translations also "xinyi" and "taipei city").
 * Counties come first, then districts with the most boxes.
 */
export function suggestAreas(boxes: readonly IBoxBoxLocation[], query: string, limit = 4, translations?: Translations): AreaSuggestion[] {
  const q = compact(query);
  if (q.length === 0) return [];
  const counts = new Map<string, AreaSuggestion>();
  const add = (area: Area) => {
    const key = areaKey(area);
    const entry = counts.get(key);
    if (entry) entry.count++;
    else counts.set(key, { area, count: 1 });
  };
  for (const box of boxes) {
    const county = compact(box.country);
    const full = county + compact(box.city);
    const countyEn = translations?.counties[box.country] ?? '';
    const districtEn = translations?.districts[box.country + box.city] ?? '';
    // A county match stands for its districts too, so they aren't listed separately. (Without
    // translations the English is '', which never contains the non-empty query.)
    if (county.includes(q) || englishForms(countyEn).some((form) => form.includes(q))) add({ county: box.country });
    else if (full.includes(q) || englishForms(`${districtEn} ${countyEn}`).some((form) => form.includes(q))) add({ county: box.country, district: box.city });
  }
  return [...counts.values()]
    .sort((a, b) => Number(a.area.district !== undefined) - Number(b.area.district !== undefined) || b.count - a.count)
    .slice(0, limit);
}

/** Boxes matching the query; when `rank` is given (distance), nearest first. */
export function searchBoxes(
  boxes: readonly IBoxBoxLocation[],
  query: string,
  rank?: (box: IBoxBoxLocation) => number,
  translations?: Translations,
): IBoxBoxLocation[] {
  const matches = boxes.filter(box => matchesQuery(box, query, translations));
  if (rank) {
    const keyed = matches.map(box => ({ box, key: rank(box) }));
    keyed.sort((a, b) => a.key - b.key);
    return keyed.map(({ box }) => box);
  }
  return matches;
}

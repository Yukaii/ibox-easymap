import { en } from '../../../src/i18n/messages/en';
import { zhTW } from '../../../src/i18n/messages/zh-TW';
import type { BoxSize, IBoxBoxLocation } from '../../../src/types';
import { positionOf } from '../../../src/utils/box';
import { formatSizeCm, KNOWN_SIZE_KEYS, type KnownSizeKey, sizeKey, sortBySize } from '../../../src/utils/boxSize';
import { distanceMeters, type LngLat, nearestFirst } from '../../../src/utils/geo';
import { type Area, areaLabel, inArea, matchesQuery, normalize } from '../../../src/utils/search';
import type { Dataset } from './data';
import { boxLinks } from './links';

/** A box as the tools return it: the Chinese, the English where it's known, and the two links. */
export interface BoxResult {
  id: string;
  name: string;
  nameEn?: string;
  county: string;
  district: string;
  address: string;
  addressEn?: string;
  location?: string;
  locationEn?: string;
  lat: number;
  lng: number;
  /** Cabinet generation (2–4), when stated. */
  generation?: number;
  distanceM?: number;
  url: string;
  appUrl: string;
}

const round6 = (value: number) => Math.round(value * 1e6) / 1e6;

export function boxResult(box: IBoxBoxLocation, data: Pick<Dataset, 'translations'>, distance?: number): BoxResult {
  const english = data.translations?.boxes[box.ADMId];
  const [lng, lat] = positionOf(box) ?? [Number.NaN, Number.NaN];
  return {
    id: box.ADMId,
    name: box.ADMName,
    ...(english?.name ? { nameEn: english.name } : {}),
    county: box.country,
    district: box.city,
    address: box.AllAddress,
    ...(english?.address ? { addressEn: english.address } : {}),
    ...(box.ADMLocation ? { location: box.ADMLocation } : {}),
    ...(english?.location ? { locationEn: english.location } : {}),
    lat: round6(lat),
    lng: round6(lng),
    ...(box.iBoxGeneration > 0 ? { generation: box.iBoxGeneration } : {}),
    ...(distance === undefined ? {} : { distanceM: Math.round(distance) }),
    ...boxLinks(box.ADMId),
  };
}

// ── Reading place text ───────────────────────────────────────────────────────

const CN_DIGITS: Record<string, string> = { 一: '1', 二: '2', 三: '3', 四: '4', 五: '5', 六: '6', 七: '7', 八: '8', 九: '9', 十: '10' };

/** English words as Chunghwa Post's romanisation abbreviates them (boxes.en.json's addresses). */
const ENGLISH_ABBREVIATIONS: [RegExp, string][] = [
  [/\bdistrict\b/g, 'dist.'],
  [/\broad\b/g, 'rd.'],
  [/\bstreet\b/g, 'st.'],
  [/\bsection\b/g, 'sec.'],
  [/\blane\b/g, 'ln.'],
  [/\balley\b/g, 'aly.'],
  [/\bavenue\b/g, 'ave.'],
  [/\bboulevard\b/g, 'blvd.'],
  [/\bnumber\b/g, 'no.'],
  [/\b(dist|rd|st|sec|ln|aly|ave|blvd|no)\b(?!\.)/g, '$1.'],
];
const DIRECTIONS: [RegExp, string][] = [
  [/\beast\b/g, 'e.'],
  [/\bwest\b/g, 'w.'],
  [/\bnorth\b/g, 'n.'],
  [/\bsouth\b/g, 's.'],
];

/**
 * Place text folded the way the box data is written: search.ts's `normalize` (full-width, 台/臺,
 * case, apostrophes), 四段 → 4段, without a leading postal code, the country, floors and "near".
 */
export function cleanPlace(text: string): string {
  let t = normalize(text)
    .replace(/[，,、;；()（）「」【】]/g, ' ')
    .replace(/^\d{3}(?:\d{2,3})?(?=\s|[一-鿿])/u, ' ')
    .replace(/中華民國|臺灣省?|\btaiwan\b|\br\.o\.c\.?/g, ' ')
    .replace(/([一二三四五六七八九十])段/g, (_, n: string) => `${CN_DIGITS[n]}段`)
    .replace(/(?:地下)?\d+樓(?:之\d+)?|\bb?\d+f\b/g, ' ')
    .replace(/附近|旁邊|周邊|\bnear\b|\baround\b/g, ' ');
  for (const [pattern, abbreviation] of ENGLISH_ABBREVIATIONS) t = t.replace(pattern, abbreviation);
  return t.replace(/\s+/g, ' ').trim();
}

interface AreaForm {
  form: string;
  english: boolean;
  county: string;
  district?: string;
  /** Too short or common to stand alone (北區, "East"): only counts inside a named county. */
  needsCounty: boolean;
}

const AMBIGUOUS_CORES = new Set(['east', 'west', 'north', 'south', 'central']);
const forms = new WeakMap<Dataset, AreaForm[]>();

/** Every way a county or district is written: 臺北市, 臺北, taipei city, taipei; 信義區, xinyi dist., xinyi. */
function areaForms(data: Dataset): AreaForm[] {
  let list = forms.get(data);
  if (list) return list;
  list = [];
  const seen = new Set<string>();
  for (const box of data.boxes) {
    const key = `${box.country}/${box.city}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (!seen.has(box.country)) {
      seen.add(box.country);
      list.push({ form: normalize(box.country), english: false, county: box.country, needsCounty: false });
      if (box.country.length >= 3) list.push({ form: normalize(box.country.slice(0, -1)), english: false, county: box.country, needsCounty: false });
      const english = data.translations?.counties[box.country];
      if (english) {
        list.push({ form: normalize(english), english: true, county: box.country, needsCounty: false });
        list.push({ form: normalize(english.replace(/\s+(?:City|County)$/, '')), english: true, county: box.country, needsCounty: false });
      }
    }
    if (!box.city) continue;
    const district = { county: box.country, district: box.city };
    list.push({ form: normalize(box.city), english: false, ...district, needsCounty: box.city.length <= 2 });
    const english = data.translations?.districts[box.country + box.city];
    if (english) {
      const core = normalize(english.replace(/\s+(?:Dist\.|City|Township)$/, ''));
      const needsCounty = AMBIGUOUS_CORES.has(core) || core.length < 4;
      list.push({ form: normalize(english), english: true, ...district, needsCounty });
      list.push({ form: core, english: true, ...district, needsCounty });
    }
  }
  list.sort((a, b) => b.form.length - a.form.length);
  forms.set(data, list);
  return list;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** "Zhongshan Rd." is a road, not 中山區; "Taipei" in "Taipei St." isn't the city either. */
const NOT_A_ROAD = String.raw`(?!\s*(?:[nsew]\.?\s*|north\s*|south\s*|east\s*|west\s*)?(?:rd|road|st|street|blvd|boulevard|ave|avenue|ln|lane|aly|alley|expwy)\b)`;

function findForm(text: string, { form, english }: AreaForm): [start: number, end: number] | null {
  if (!english) {
    const start = text.indexOf(form);
    return start < 0 ? null : [start, start + form.length];
  }
  const match = new RegExp(`(?<![a-z0-9])${escapeRegExp(form)}(?![a-z0-9])${NOT_A_ROAD}`).exec(text);
  return match ? [match.index, match.index + form.length] : null;
}

/** The counties and districts named in the text, and the text without them. */
export function readAreas(data: Dataset, cleaned: string): { counties: Set<string>; districts: Area[]; rest: string } {
  let text = cleaned;
  const counties = new Set<string>();
  const districts = new Map<string, Area>();
  const all = areaForms(data);
  const take = (span: [number, number]) => {
    text = `${text.slice(0, span[0])} ${text.slice(span[1])}`;
  };
  for (const entry of all) {
    if (entry.district !== undefined) continue;
    const span = findForm(text, entry);
    if (!span) continue;
    for (const other of all) if (other.district === undefined && other.form === entry.form) counties.add(other.county);
    take(span);
  }
  for (const entry of all) {
    if (entry.district === undefined) continue;
    if (counties.size > 0 ? !counties.has(entry.county) : entry.needsCounty) continue;
    const span = findForm(text, entry);
    if (!span) continue;
    for (const other of all) {
      if (other.district === undefined || other.form !== entry.form) continue;
      if (counties.size > 0 && !counties.has(other.county)) continue;
      districts.set(`${other.county}/${other.district}`, { county: other.county, district: other.district });
    }
    take(span);
  }
  // Leftover type words once the names are gone ("Xinyi District, Taipei" → "district")
  const rest = text.replace(/(?<![a-z])(?:dist\.|city|county|township)(?![a-z])/g, ' ').replace(/\s+/g, ' ').trim();
  return { counties, districts: [...districts.values()], rest };
}

const HOUSE = [/\d+(?:[-之]\d+)?號/g, /\bno\.\s*\d+(?:-\d+)?/g];
const ALLEY = [/\d+弄/g, /\baly\.\s*\d+/g];
const LANE = [/\d+巷/g, /\bln\.\s*\d+/g];

function strip(text: string, patterns: RegExp[]): string {
  return patterns.reduce((t, pattern) => t.replace(pattern, ' '), text).replace(/\s+/g, ' ').trim();
}

/** The text as typed, then without the house number, the 弄 and the 巷, in turn. */
function broadenings(rest: string): string[] {
  const withDirections = DIRECTIONS.reduce((t, [pattern, abbreviation]) => t.replace(pattern, abbreviation), rest);
  const noHouse = strip(withDirections, HOUSE);
  const noAlley = strip(noHouse, ALLEY);
  const noLane = strip(noAlley, LANE);
  // Bare numbers ("Taipei 101") would match house numbers anywhere: not a place on their own
  const placeLike = (variant: string) => variant.split(' ').some((term) => term.length > 0 && !/^[\d.-]+$/.test(term));
  return [...new Set([withDirections, noHouse, noAlley, noLane])].filter(placeLike);
}

export interface PlaceMatch {
  /** The counties or districts the text named (districts when any were named). */
  areas: Area[];
  /** What was matched against names and addresses after the areas came out; '' for an area alone. */
  searched: string;
  /** The text minus its area names, as typed. */
  rest: string;
  /** True when part of the text had to be dropped to find anything. */
  broadened: boolean;
  boxes: IBoxBoxLocation[];
}

/**
 * Boxes matching free text: county and district names (Chinese or English) become filters, the
 * rest must appear in a box's name, on-site location or address (search.ts's `matchesQuery`, which
 * also knows the English and the kanji forms). When nothing matches, the house number, 弄 and 巷
 * are dropped in turn; then, if an area was named, the whole area is the answer.
 */
export function matchPlace(data: Dataset, text: string): PlaceMatch {
  const { counties, districts, rest } = readAreas(data, cleanPlace(text));
  const areas: Area[] = districts.length > 0 ? districts : [...counties].map((county) => ({ county }));
  const pool = areas.length > 0 ? data.boxes.filter((box) => areas.some((area) => inArea(box, area))) : data.boxes;
  const variants = broadenings(rest);
  for (const [index, variant] of variants.entries()) {
    const boxes = pool.filter((box) => matchesQuery(box, variant, data.translations));
    if (boxes.length > 0) return { areas, searched: variant, rest, broadened: index > 0, boxes };
  }
  if (areas.length > 0) return { areas, searched: '', rest, broadened: variants.length > 0, boxes: pool };
  return { areas, searched: variants[0] ?? '', rest, broadened: false, boxes: [] };
}

/** Matches for search_iboxes: boxes whose name has the text first, then address matches. */
export function searchPlace(data: Dataset, text: string): PlaceMatch {
  const match = matchPlace(data, text);
  if (!match.searched) return match;
  const first = normalize(match.searched).split(' ')[0];
  const named = match.boxes.filter((box) => normalize(box.ADMName).includes(first) || normalize(data.translations?.boxes[box.ADMId]?.name ?? '').includes(first));
  const rest = match.boxes.filter((box) => !named.includes(box));
  return { ...match, boxes: [...named, ...rest] };
}

// ── Geocoding ────────────────────────────────────────────────────────────────

export interface AreaCount {
  area: Area;
  count: number;
}

export type Geocoded =
  | { kind: 'found'; position: LngLat; label: string; precision: 'box' | 'street' | 'area'; count: number; broadened: boolean }
  | { kind: 'ambiguous'; label: string; candidates: AreaCount[] }
  | { kind: 'not-found'; searched: string };

/** Matches spread over areas further apart than this are different places ("中正路" in every county). */
const SPREAD_LIMIT_M = 8000;

function centroid(points: readonly LngLat[]): LngLat {
  const [lng, lat] = points.reduce(([x, y], [px, py]) => [x + px, y + py], [0, 0]);
  return [lng / points.length, lat / points.length];
}

function byArea(boxes: readonly IBoxBoxLocation[]): (AreaCount & { points: LngLat[] })[] {
  const groups = new Map<string, AreaCount & { points: LngLat[] }>();
  for (const box of boxes) {
    const position = positionOf(box);
    if (!position) continue;
    const key = `${box.country}/${box.city}`;
    const group = groups.get(key) ?? { area: { county: box.country, district: box.city }, count: 0, points: [] };
    group.count++;
    group.points.push(position);
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => b.count - a.count);
}

/**
 * A position for place text, from the box data alone (no geocoding service): the centre of the
 * boxes that match it (a box name, a road, a district). A county alone, or matches in places far
 * apart, come back as candidates to choose from rather than a guess.
 */
export function geocode(data: Dataset, text: string): Geocoded {
  const match = matchPlace(data, text);
  const groups = byArea(match.boxes);
  if (groups.length === 0) return { kind: 'not-found', searched: match.searched || cleanPlace(text) };
  const countyOnly = !match.searched && match.areas.every((area) => area.district === undefined);
  const points = groups.flatMap((group) => group.points);
  const center = centroid(points);
  const spread = Math.max(...groups.map((group) => distanceMeters(center, centroid(group.points))));
  if (countyOnly || (groups.length > 1 && spread > SPREAD_LIMIT_M)) {
    const label = match.searched || match.areas.map(areaLabel).join('/');
    return { kind: 'ambiguous', label, candidates: groups.slice(0, 8).map(({ area, count }) => ({ area, count })) };
  }
  const where = groups.map((group) => areaLabel(group.area)).join('/');
  const label = match.searched ? `${match.searched} (${where})` : where;
  const precision = !match.searched ? 'area' : points.length === 1 ? 'box' : 'street';
  return { kind: 'found', position: center, label, precision, count: points.length, broadened: match.broadened };
}

/** The boxes nearest a position, with distances in metres. */
export function nearestBoxes(data: Dataset, origin: LngLat, limit: number) {
  return nearestFirst(data.boxes, origin, positionOf, limit);
}

// ── Sizes ────────────────────────────────────────────────────────────────────

export interface SizeRow {
  name: string;
  nameEn: string;
  /** Width × height × depth in centimetres */
  cm: string;
}

/** Chunghwa Post's compartment sizes, largest first: what any box may have (the data doesn't say which). */
export function sizeCatalogue(): SizeRow[] {
  return KNOWN_SIZE_KEYS.map((key) => {
    const [Width, High, Deep] = key.split('x').map(Number);
    return { name: zhTW.sizes[key], nameEn: en.sizes[key], cm: formatSizeCm({ Width, High, Deep }) };
  });
}

export interface LiveSizeRow extends SizeRow {
  free: number;
  total: number;
}

/** A live answer's sizes, largest first, named in Chinese and English (a size we don't know by its cm). */
export function sizeRows(sizes: readonly BoxSize[]): LiveSizeRow[] {
  return sortBySize(sizes).map((size) => {
    const key = sizeKey(size);
    const known = (KNOWN_SIZE_KEYS as readonly string[]).includes(key);
    const cm = formatSizeCm(size);
    return {
      name: known ? zhTW.sizes[key as KnownSizeKey] : cm,
      nameEn: known ? en.sizes[key as KnownSizeKey] : cm,
      cm,
      free: size.FreeCount,
      total: size.TotalCount,
    };
  });
}

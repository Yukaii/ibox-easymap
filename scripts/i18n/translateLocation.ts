/**
 * Chinese addresses → English, the way Taiwan writes addresses in English (Chunghwa Post style:
 * "1F., No. 42, Sec. 7, Zhongshan N. Rd."), using the official road and district name tables.
 * Rule-based only: an address is translated when every part of it is understood, otherwise it's
 * left in Chinese. Adapted from taipei-trash's stop-location translator, extended with floors,
 * buildings, house-number lists and ranges, and village prefixes for ibox addresses.
 */

import { translateVillage } from './translateNames';

export interface PostTables {
  /** Chinese road name → English, e.g. 中山北路 → Zhongshan N. Rd. */
  roads: Map<string, string>;
  /** Chinese district (with or without its city) → English district, e.g. 士林區 → Shilin Dist. */
  districts: Map<string, string>;
  /** Chinese county/city → English, e.g. 臺北市 → Taipei City. */
  counties: Map<string, string>;
}

export interface LocationTranslation {
  /** English, or null when part of the location couldn't be understood. */
  en: string | null;
  /** Why it wasn't translated, for the coverage report. */
  reason?: 'no-road' | 'leftover';
  leftover?: string;
}

export interface TranslateOptions {
  /** Translates a trailing parenthetical note (without its brackets); untranslated notes stay Chinese. */
  note?: (text: string) => string | null;
}

const CITY = /^(?:臺北市|台北市|新北市|基隆市|桃園市|新竹市|臺中市|台中市|臺南市|台南市|高雄市|宜蘭縣|彰化縣|雲林縣|新竹縣|苗栗縣|南投縣|嘉義市|嘉義縣|屏東縣|花蓮縣|臺東縣|台東縣|澎湖縣|金門縣|連江縣)/;
const DIGITS = '０１２３４５６７８９';
const CN_DIGITS: Record<string, number> = { 零: 0, 〇: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
/** Variant characters some addresses use where the post tables use the standard form. */
const VARIANTS: Record<string, string> = { 台: '臺', 峯: '峰', 菓: '果', 舘: '館', 恒: '恆', 双: '雙', 褔: '福' };
const LATIN_FULL = /[Ａ-Ｚａ-ｚ]/g;

/** Full-width digits and letters → ASCII, dashes and tildes unified, whitespace and labels dropped. */
export function normalise(text: string): string {
  return text
    .replace(/[０-９]/g, d => String(DIGITS.indexOf(d)))
    .replace(LATIN_FULL, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[－—–]/g, '-')
    .replace(/[～〜]/g, '~')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/ㄧ/g, '一') // bopomofo yi typed for 一
    .replace(/[\u200b-\u200f\u2060\ufeff]/g, '')
    .replace(/\s+/g, '')
    .replace(/^[^：:]{1,6}[：:]/, '') // labels such as 停整點：
    .trim();
}

/** 七 → 7, 十二 → 12, 二十 → 20, 7 → 7. */
export function parseNumber(text: string): number | null {
  if (/^\d+$/.test(text)) return Number(text);
  if (!/^[零〇一二三四五六七八九十]+$/.test(text)) return null;
  if (text === '十') return 10;
  const [tens, ones] = text.includes('十') ? text.split('十') : ['', text];
  const t = text.includes('十') ? (tens ? CN_DIGITS[tens] : 1) : 0;
  const o = ones ? CN_DIGITS[ones] ?? 0 : 0;
  return t * 10 + o;
}

/** Where something is relative to the address: 前, 對面, 旁… */
const POSITIONS: [RegExp, string][] = [
  [/^斜對面$/, 'Diagonally opposite'],
  [/^(?:口對面|巷口對面)$/, 'Opposite the entrance of'],
  [/^(?:對面|對側)$/, 'Opposite'],
  [/^(?:前面|前方|前)$/, 'In front of'],
  [/^(?:旁邊|旁側|旁)$/, 'Next to'],
  [/^(?:附近|周邊)$/, 'Near'],
  [/^(?:後面|後方|後)$/, 'Behind'],
  [/^(?:口|路口|巷口|弄口|門口)$/, 'At the entrance of'],
  [/^(?:底|巷底|弄底|盡頭)$/, 'At the end of'],
  [/^(?:內|巷內|弄內)$/, 'Inside'],
  [/^(?:邊|側)$/, 'Beside'],
  [/^東側$/, 'East side of'],
  [/^西側$/, 'West side of'],
  [/^南側$/, 'South side of'],
  [/^北側$/, 'North side of'],
  [/^轉角(?:處)?$/, 'At the corner of'],
];

const SIDES: Record<string, string> = { 左前: 'front-left', 右前: 'front-right', 左後: 'back-left', 右後: 'back-right' };
/** 「左前方2公尺」 → "2 m front-left of" */
function distancePosition(rest: string): string | null {
  const match = rest.match(/^(左前|右前|左後|右後)方?(\d+(?:\.\d+)?)(?:公尺|米|m)$/);
  return match ? `${match[2]} m ${SIDES[match[1]!]} of` : null;
}

interface Parsed {
  road: string;
  section?: number;
  lane?: string;
  alley?: string;
  /** House numbers: one, a list (150、152號) or a range (269~271號). */
  numbers?: string[];
  range?: boolean;
  /** 臨 numbers are provisional house numbers (臨時門牌) */
  temporary?: boolean;
  zone?: string;
  building?: string;
  floor?: string;
  rest: string;
}

function variantOf(text: string): string {
  return text.replace(/[台峯菓舘恒双褔]/g, c => VARIANTS[c] ?? c);
}

/** Longest road name in the table that starts at the beginning of `text`. */
function matchRoad(text: string, roads: Map<string, string>): string | null {
  for (let length = Math.min(text.length, 10); length >= 2; length--) {
    const candidate = text.slice(0, length);
    if (roads.has(candidate)) return candidate;
    const variant = variantOf(candidate);
    if (variant !== candidate && roads.has(variant)) return variant;
  }
  return null;
}

const HOUSE = String.raw`\d+(?:[-之]\d+)?`;
const NUMBER_LIST = new RegExp(String.raw`^(臨)?(${HOUSE})((?:(?:號?(?:、|,|，|\.|及|和))${HOUSE})*)(?:[~至](${HOUSE}))?(?:號|号)(?:之(\d+))?`);
const FLOOR_CN = '一二三四五六七八九十';

function parseAddress(text: string, tables: PostTables): Parsed | null {
  const road = matchRoad(text, tables.roads);
  if (!road) return null;
  // The match may have used a variant character, so slice by the original text's length
  let rest = text.slice(road.length);
  const parsed: Parsed = { road, rest };
  const take = (pattern: RegExp) => {
    const match = rest.match(pattern);
    if (!match) return null;
    rest = rest.slice(match[0].length);
    return match;
  };
  const section = take(/^([\d零〇一二三四五六七八九十]+)段/);
  if (section) parsed.section = parseNumber(section[1]!) ?? undefined;
  const lane = take(/^(\d+(?:[-之]\d+)?)巷/);
  if (lane) parsed.lane = lane[1]!.replace('之', '-');
  const alley = take(/^(\d+(?:之\d+)?)弄/);
  if (alley) parsed.alley = alley[1]!.replace('之', '-');
  const number = take(NUMBER_LIST);
  if (number) {
    const first = number[2]!.replace('之', '-');
    const more = number[3] ? number[3].split(/號?(?:、|,|，|\.|及|和)/).filter(Boolean).map(n => n.replace('之', '-')) : [];
    const suffix = number[5] ? `-${number[5]}` : '';
    if (number[4]) {
      parsed.numbers = [first, number[4].replace('之', '-')];
      parsed.range = true;
    } else {
      parsed.numbers = [first, ...more].map((n, index, all) => (index === all.length - 1 ? n + suffix : n));
    }
    if (number[1]) parsed.temporary = true;
  }
  const zone = take(/^([A-Z]\d*)區/);
  if (zone) parsed.zone = zone[1];
  const building = take(/^([A-Z]\d*|[東西南北])棟/);
  if (building) parsed.building = building[1];
  const floor = take(new RegExp(`^(B?\\d+|[${FLOOR_CN}]+)(?:樓|F|f)(?:之(\\d+))?`));
  if (floor) {
    const level = /^[B\d]/.test(floor[1]!) ? floor[1]! : String(parseNumber(floor[1]!));
    parsed.floor = level.startsWith('B') ? level : `${level}F.`;
    if (floor[2]) parsed.floor += `-${floor[2]}`;
  } else {
    const basement = take(/^(B\d+)/);
    if (basement) parsed.floor = basement[1];
  }
  parsed.rest = rest;
  return parsed;
}

const BUILDING_DIRECTION: Record<string, string> = { 東: 'East', 西: 'West', 南: 'South', 北: 'North' };

function roadEnglish(parsed: Parsed, tables: PostTables): string {
  const base = tables.roads.get(parsed.road) ?? parsed.road;
  return parsed.section ? `Sec. ${parsed.section}, ${base}` : base;
}

function numberEnglish(parsed: Parsed): string | null {
  const numbers = parsed.numbers;
  if (!numbers?.length) return null;
  const temporary = parsed.temporary ? ' (temp.)' : '';
  if (numbers.length === 1) return `No. ${numbers[0]}${temporary}`;
  if (parsed.range) return `Nos. ${numbers[0]}–${numbers[1]}${temporary}`;
  return `Nos. ${numbers.slice(0, -1).join(', ')} & ${numbers.at(-1)}${temporary}`;
}

/** "1F., Bldg. B4, Zone B, No. 42, Sec. 7, Zhongshan N. Rd." from the parsed parts, smallest unit first. */
function englishAddress(parsed: Parsed, tables: PostTables): string {
  const parts: string[] = [];
  if (parsed.floor) parts.push(parsed.floor);
  if (parsed.building) {
    const direction = BUILDING_DIRECTION[parsed.building];
    parts.push(direction ? `${direction} Bldg.` : `Bldg. ${parsed.building}`);
  }
  if (parsed.zone) parts.push(`Zone ${parsed.zone}`);
  const number = numberEnglish(parsed);
  if (number) parts.push(number);
  if (parsed.alley) parts.push(`Aly. ${parsed.alley}`);
  if (parsed.lane) parts.push(`Ln. ${parsed.lane}`);
  if (parsed.road) parts.push(roadEnglish(parsed, tables));
  return parts.join(', ');
}

/** A trailing parenthetical note, e.g. (近6號出口), split off the rest of the text. */
function splitNote(text: string): { body: string; note: string } {
  const note = text.match(/[〈(【﹝［[][^〈(【﹝［[〉)】﹞］\]]*[〉)】﹞］\]]$/)?.[0] ?? '';
  return { body: note ? text.slice(0, -note.length) : text, note };
}

function withNote(english: string, note: string, options: TranslateOptions): string {
  if (!note) return english;
  const inner = note.slice(1, -1);
  const translated = options.note?.(inner);
  return translated ? `${english} (${translated})` : `${english} ${note}`;
}

export function translateLocation(raw: string, tables: PostTables, options: TranslateOptions = {}): LocationTranslation {
  let text = normalise(raw);
  // The city and district are shown separately; drop them here
  text = text.replace(CITY, '');
  const district = text.match(/^[^\d路街道段巷弄號]{1,3}?[區鄉鎮市]/)?.[0];
  if (district && tables.districts.has(district)) text = text.slice(district.length);
  text = text.replace(/^[，,、]/, '');

  const { body, note } = splitNote(text);
  text = body;

  // Junctions: 中山路與民權路口 / 中山路、民權路交叉口 / 鄭州路及環河北路1段交口 / 愛國東路及金山南路轉角處
  const junction = text.match(/^(.+?)(?:與|和|及|、|\/)(.+?)(?:交叉口|交口|口|轉角處|轉角)$/);
  if (junction) {
    const a = parseAddress(junction[1]!, tables);
    // 公正街路口: the 路 belongs to 路口, not the road name
    const whole = parseAddress(junction[2]!, tables);
    const b = whole && !whole.rest ? whole : junction[2]!.endsWith('路') ? parseAddress(junction[2]!.slice(0, -1), tables) : whole;
    if (a && b && !a.rest && !b.rest) {
      const corner = /轉角/.test(text) ? 'Corner of' : 'Junction of';
      return { en: withNote(`${corner} ${englishAddress(a, tables)} & ${englishAddress(b, tables)}`, note, options) };
    }
  }

  // A village (and neighbourhood) before the road: 大同里大同路二段182號 → "No. 182, Sec. 2,
  // Datong Rd., Datong Vil."; rural addresses may have no road at all: 金崙村323號 → "No. 323, Jinlun Vil."
  let parsed: Parsed | null = null;
  let locality = '';
  for (let length = 1; length <= 4 && !parsed; length++) {
    const village = text.slice(0, length + 1).match(/^([\u4e00-\u9fff]+)(里|村)$/);
    if (!village) continue;
    const neighbourhood = text.slice(length + 1).match(/^(\d+)鄰/);
    const after = text.slice(length + 1 + (neighbourhood?.[0].length ?? 0));
    const onRoad = parseAddress(after, tables);
    const numberOnly = after.match(NUMBER_LIST);
    const name = translateVillage(village[0], tables)?.en;
    if (!name || !(onRoad || numberOnly)) continue;
    locality = [neighbourhood ? `Neighborhood ${neighbourhood[1]}` : '', name].filter(Boolean).join(', ');
    parsed = onRoad ?? {
      road: '',
      numbers: [numberOnly![2]!.replace('之', '-') + (numberOnly![5] ? `-${numberOnly![5]}` : '')],
      temporary: Boolean(numberOnly![1]),
      rest: after.slice(numberOnly![0].length),
    };
  }
  parsed ??= parseAddress(text, tables);
  if (!parsed) return { en: null, reason: 'no-road' };
  const address = [englishAddress(parsed, tables), locality].filter(Boolean).join(', ');
  const rest = parsed.rest;
  if (!rest) return { en: withNote(address, note, options) };
  const position = POSITIONS.find(([pattern]) => pattern.test(rest))?.[1] ?? distancePosition(rest);
  if (position) return { en: withNote(`${position} ${address}`, note, options) };
  return { en: null, reason: 'leftover', leftover: rest };
}

/** Build the lookup tables from the Chunghwa Post files (scripts/i18n/post-tables.json). */
export function buildTables(roads: [string, string][], districts: { zh: string; en: string }[]): PostTables {
  const roadMap = new Map<string, string>();
  for (const [zh, en] of roads) {
    // Section rows (中山北路一段 → Sec. 1, Zhongshan N. Rd.) are rebuilt from the base road, and
    // some roads only appear with sections, so derive the base name from them too
    const section = zh.match(/^(.+?)[零〇一二三四五六七八九十\d]+段$/);
    if (section) {
      const base = en.replace(/^Sec\.\s*\d+,\s*/, '');
      if (!roadMap.has(section[1]!) && base !== en) roadMap.set(section[1]!, base);
      continue;
    }
    roadMap.set(zh, en);
  }
  const districtMap = new Map<string, string>();
  const countyMap = new Map<string, string>();
  for (const { zh, en } of districts) {
    const short = zh.replace(CITY, '');
    const [englishDistrict, englishCounty] = en.split(',').map(part => part.trim());
    districtMap.set(short, englishDistrict!);
    districtMap.set(zh, englishDistrict!);
    const county = zh.match(CITY)?.[0];
    if (county && englishCounty) countyMap.set(county, englishCounty);
  }
  return { roads: roadMap, districts: districtMap, counties: countyMap };
}

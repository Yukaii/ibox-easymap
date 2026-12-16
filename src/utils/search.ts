import type { IBoxBoxLocation } from '../types';

/**
 * Folds the ways people type the same place: full-width letters and digits (ｉ, ５段), 台/臺,
 * letter case and spaces. Applied to both the query and the box text.
 */
export function normalize(text: string): string {
  return text.normalize('NFKC').replace(/台/g, '臺').toLowerCase().replace(/\s+/g, ' ').trim();
}

const haystacks = new WeakMap<IBoxBoxLocation, string>();

function haystackOf(box: IBoxBoxLocation): string {
  let text = haystacks.get(box);
  if (text === undefined) {
    text = normalize([box.ADMName, box.ADMLocation, box.country, box.city, box.address, box.AllAddress, box.zip].join(' '));
    haystacks.set(box, text);
  }
  return text;
}

/** True when every word of the query appears in the box's name, place or address. */
export function matchesQuery(box: IBoxBoxLocation, query: string): boolean {
  const terms = normalize(query).split(' ').filter(Boolean);
  if (terms.length === 0) return true;
  const text = haystackOf(box);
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

/**
 * Counties and districts whose name contains the query ("信義" → 臺北市信義區, 基隆市信義區;
 * "臺北" → 臺北市; "臺北市信義" → 臺北市信義區). Counties come first, then districts with the
 * most boxes.
 */
export function suggestAreas(boxes: readonly IBoxBoxLocation[], query: string, limit = 4): AreaSuggestion[] {
  const q = normalize(query).replace(/ /g, '');
  if (q.length === 0) return [];
  const counts = new Map<string, AreaSuggestion>();
  const add = (area: Area) => {
    const key = areaKey(area);
    const entry = counts.get(key);
    if (entry) entry.count++;
    else counts.set(key, { area, count: 1 });
  };
  for (const box of boxes) {
    const county = normalize(box.country);
    const full = county + normalize(box.city);
    // A county match stands for its districts too, so they aren't listed separately
    if (county.includes(q)) add({ county: box.country });
    else if (full.includes(q)) add({ county: box.country, district: box.city });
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
): IBoxBoxLocation[] {
  const matches = boxes.filter(box => matchesQuery(box, query));
  if (rank) {
    const keyed = matches.map(box => ({ box, key: rank(box) }));
    keyed.sort((a, b) => a.key - b.key);
    return keyed.map(({ box }) => box);
  }
  return matches;
}

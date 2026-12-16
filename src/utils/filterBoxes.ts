import type { IBoxBoxLocation } from '../types';

export const ALL = 'all';

export interface BoxFilter {
  /** County (縣市), or `ALL`. Matches `box.country`. */
  county: string;
  /** Township/district (鄉鎮市區), or `ALL`. Matches `box.city`. */
  region: string;
  /** Free-text search over name and address fields, case-insensitive. */
  search: string;
}

type SearchableBox = Pick<IBoxBoxLocation, 'ADMName' | 'country' | 'city' | 'address' | 'AllAddress'>;

export function matchesSearch(box: SearchableBox, search: string): boolean {
  const term = search.trim().toLowerCase();
  if (!term) return true;
  return [box.ADMName, box.country, box.city, box.address, box.AllAddress].some((field) =>
    field.toLowerCase().includes(term),
  );
}

export function matchesFilter(box: SearchableBox, filter: BoxFilter): boolean {
  if (filter.county !== ALL && box.country !== filter.county) return false;
  if (filter.region !== ALL && box.city !== filter.region) return false;
  return matchesSearch(box, filter.search);
}

export function filterBoxes<T extends SearchableBox>(boxes: readonly T[], filter: BoxFilter): T[] {
  return boxes.filter((box) => matchesFilter(box, filter));
}

/** Sorted unique counties. */
export function listCounties(boxes: readonly Pick<IBoxBoxLocation, 'country'>[]): string[] {
  return [...new Set(boxes.map((box) => box.country))].sort();
}

/** Sorted unique regions within a county; empty when no county is chosen. */
export function listRegions(boxes: readonly Pick<IBoxBoxLocation, 'country' | 'city'>[], county: string): string[] {
  if (county === ALL) return [];
  return [...new Set(boxes.filter((box) => box.country === county).map((box) => box.city))].sort();
}

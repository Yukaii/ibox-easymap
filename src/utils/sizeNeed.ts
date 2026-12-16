import type { BoxSize } from '../types';
import { type KnownSizeKey, sizeKey } from './boxSize';

/**
 * "I need a ___ locker": the smallest compartment a parcel needs. Each need is named after a
 * catalogue size (see boxSize.ts) and counts every compartment the parcel fits into, so 中 also
 * counts 寬中箱, 大箱, 特大箱, 加大箱 and 超大箱. A parcel can go in any way round, so "fits"
 * compares sorted dimensions: 薄箱 (34×12×47) never counts for 小 (14×17×47), since 12 < 14.
 */
export const SIZE_NEEDS = ['small', 'medium', 'large', 'xlarge'] as const;
export type SizeNeed = (typeof SIZE_NEEDS)[number];

type Dimensions = Pick<BoxSize, 'Width' | 'High' | 'Deep'>;

/** The catalogue compartment each need is measured against, in millimetres. */
export const NEED_REFERENCE: Record<SizeNeed, Dimensions> = {
  small: { Width: 140, High: 170, Deep: 470 }, // 小箱
  medium: { Width: 340, High: 170, Deep: 470 }, // 中箱
  large: { Width: 340, High: 270, Deep: 470 }, // 大箱
  xlarge: { Width: 340, High: 310, Deep: 470 }, // 特大箱
};

/** The catalogue key of the need's reference size, for its localized name (`t.sizes[key]`). */
export const needSizeKey = (need: SizeNeed) => sizeKey(NEED_REFERENCE[need]) as KnownSizeKey;

const sorted = (d: Dimensions) => [d.Width, d.High, d.Deep].sort((a, b) => a - b);

/** Whether anything that fits `inner` also fits `outer`, turned any way round. */
export function fitsInside(inner: Dimensions, outer: Dimensions): boolean {
  const a = sorted(inner);
  const b = sorted(outer);
  return a.every((value, i) => value <= b[i]);
}

/** Whether a compartment of this size can take a parcel of the given need. */
export const matchesNeed = (size: Dimensions, need: SizeNeed) => fitsInside(NEED_REFERENCE[need], size);

/** Free and total compartments a parcel of this need fits into. */
export function availabilityFor(sizes: readonly BoxSize[], need: SizeNeed) {
  let free = 0;
  let total = 0;
  for (const size of sizes) {
    if (!matchesNeed(size, need)) continue;
    free += size.FreeCount;
    total += size.TotalCount;
  }
  return { free, total };
}

/**
 * Items with a known free compartment first, the rest after; each part keeps its order (which
 * is distance), so "free-first, then nearest". Unknown (`undefined`) counts as not free.
 */
export function freeFirst<T>(items: readonly T[], freeOf: (item: T) => number | undefined): T[] {
  const free: T[] = [];
  const rest: T[] = [];
  for (const item of items) ((freeOf(item) ?? 0) > 0 ? free : rest).push(item);
  return [...free, ...rest];
}

// ── persistence ──────────────────────────────────────────────────────────────

const KEY = 'ibox.sizeNeed';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function local(): Store | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const parseSizeNeed = (value: unknown): SizeNeed | null =>
  typeof value === 'string' && (SIZE_NEEDS as readonly string[]).includes(value) ? (value as SizeNeed) : null;

export function readSizeNeed(storage: Store | null = local()): SizeNeed | null {
  try {
    return parseSizeNeed(storage?.getItem(KEY));
  } catch {
    return null;
  }
}

export function writeSizeNeed(need: SizeNeed | null, storage: Store | null = local()): void {
  try {
    if (need) storage?.setItem(KEY, need);
    else storage?.removeItem(KEY);
  } catch {
    // Storage full or blocked: the choice just won't survive a reload
  }
}

import type { BoxSize } from '../types';

/** Locker sizes as `Width x High x Deep` in millimetres, largest first, with Chunghwa Post's names. */
const KNOWN_SIZES = [
  ['900x500x470', '超大箱'],
  ['500x500x470', '加大箱'],
  ['340x310x470', '特大箱'],
  ['340x270x470', '大箱'],
  ['340x240x470', '寬中箱'],
  ['340x170x470', '中箱'],
  ['340x120x470', '薄箱'],
  ['140x170x470', '小箱'],
] as const;

/** `Width x High x Deep` of a size Chunghwa Post names; messages translate each (i18n/messages). */
export type KnownSizeKey = (typeof KNOWN_SIZES)[number][0];
export const KNOWN_SIZE_KEYS: readonly KnownSizeKey[] = KNOWN_SIZES.map(([key]) => key);

const SIZE_ORDER = new Map<string, number>(KNOWN_SIZES.map(([key], index) => [key, index]));
const SIZE_LABELS = new Map<string, string>(KNOWN_SIZES);

type Dimensions = Pick<BoxSize, 'Width' | 'High' | 'Deep'>;

export const sizeKey = (size: Dimensions) => `${size.Width}x${size.High}x${size.Deep}`;

/** The size's name (e.g. 中箱), or undefined for a size we don't know. */
export const getSizeLabel = (size: Dimensions): string | undefined => SIZE_LABELS.get(sizeKey(size));

/** The size's name from a locale's table (`messages.sizes`), or undefined for a size we don't know. */
export function sizeName(size: Dimensions, names: Readonly<Record<KnownSizeKey, string>>): string | undefined {
  const key = sizeKey(size);
  return SIZE_ORDER.has(key) ? names[key as KnownSizeKey] : undefined;
}

/** Millimetres to centimetres, dropping a trailing `.0`. */
export function formatDimensionCm(mm: number): string {
  const cm = mm / 10;
  return Number.isInteger(cm) ? cm.toString() : cm.toFixed(1);
}

/** `W×H×D` in centimetres, e.g. `34×17×47`. */
export const formatSizeCm = (size: Dimensions) =>
  `${formatDimensionCm(size.Width)}×${formatDimensionCm(size.High)}×${formatDimensionCm(size.Deep)}`;

/** Known sizes in catalogue order (largest first), then unknown sizes by volume, largest first. Doesn't mutate. */
export function sortBySize<T extends Dimensions>(sizes: readonly T[]): T[] {
  return [...sizes].sort((a, b) => {
    const orderA = SIZE_ORDER.get(sizeKey(a));
    const orderB = SIZE_ORDER.get(sizeKey(b));
    if (orderA !== undefined && orderB !== undefined) return orderA - orderB;
    if (orderA !== undefined) return -1;
    if (orderB !== undefined) return 1;
    return b.Width * b.High * b.Deep - a.Width * a.High * a.Deep;
  });
}

/** Free and total compartments across all sizes. */
export function totalAvailability(sizes: readonly Pick<BoxSize, 'FreeCount' | 'TotalCount'>[]) {
  let free = 0;
  let total = 0;
  for (const size of sizes) {
    free += size.FreeCount;
    total += size.TotalCount;
  }
  return { free, total };
}

export type Fill = 'free' | 'low' | 'full';

/** How much room a size (or a whole box) has left: none, a fifth or less, or more. */
export function fillLevel(free: number, total: number): Fill {
  if (free <= 0 || total <= 0) return 'full';
  return free / total <= 0.2 ? 'low' : 'free';
}

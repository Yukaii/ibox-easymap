import { describe, expect, test } from 'bun:test';
import { getSizeLabel } from './boxSize';
import {
  availabilityFor,
  fitsInside,
  freeFirst,
  matchesNeed,
  NEED_REFERENCE,
  needSizeKey,
  SIZE_NEEDS,
  parseSizeNeed,
  readSizeNeed,
  type SizeNeed,
  writeSizeNeed,
} from './sizeNeed';

const size = (Width: number, High: number, FreeCount = 0, TotalCount = 0, Deep = 470) => ({ Width, High, Deep, FreeCount, TotalCount });

// The catalogue (boxSize.ts), W×H×D in mm
const 超大 = size(900, 500);
const 加大 = size(500, 500);
const 特大 = size(340, 310);
const 大 = size(340, 270);
const 寬中 = size(340, 240);
const 中 = size(340, 170);
const 薄 = size(340, 120);
const 小 = size(140, 170);
const catalogue = { 超大, 加大, 特大, 大, 寬中, 中, 薄, 小 };

const matching = (need: SizeNeed) =>
  Object.entries(catalogue)
    .filter(([, s]) => matchesNeed(s, need))
    .map(([name]) => name);

test('every need is named after a catalogue size', () => {
  expect(SIZE_NEEDS.map(needSizeKey)).toEqual(['140x170x470', '340x170x470', '340x270x470', '340x310x470']);
  for (const need of SIZE_NEEDS) expect(getSizeLabel(NEED_REFERENCE[need])).toBeDefined();
});

describe('fitsInside', () => {
  test('compares dimensions any way round', () => {
    expect(fitsInside(size(170, 140), 小)).toBe(true);
    expect(fitsInside(size(470, 170, 0, 0, 140), 小)).toBe(true);
  });

  test('needs every dimension to fit', () => {
    expect(fitsInside(小, 薄)).toBe(false); // 12 cm < 14 cm
    expect(fitsInside(大, 寬中)).toBe(false);
    expect(fitsInside(中, 中)).toBe(true);
  });
});

describe('matchesNeed groups the catalogue by "fits at least"', () => {
  test('小 counts everything but 薄箱', () => {
    expect(matching('small')).toEqual(['超大', '加大', '特大', '大', '寬中', '中', '小']);
  });
  test('中 counts 中箱 and up', () => {
    expect(matching('medium')).toEqual(['超大', '加大', '特大', '大', '寬中', '中']);
  });
  test('大 counts 大箱 and up', () => {
    expect(matching('large')).toEqual(['超大', '加大', '特大', '大']);
  });
  test('特大+ counts 特大箱, 加大箱 and 超大箱', () => {
    expect(matching('xlarge')).toEqual(['超大', '加大', '特大']);
  });
  test('an unknown size counts when it is big enough', () => {
    expect(matchesNeed(size(400, 400), 'xlarge')).toBe(true);
    expect(matchesNeed(size(100, 100), 'small')).toBe(false);
  });
});

test('availabilityFor sums only the matching sizes', () => {
  const sizes = [size(340, 270, 6, 6), size(140, 170, 11, 12), size(340, 170, 10, 12), size(340, 120, 3, 3)];
  expect(availabilityFor(sizes, 'small')).toEqual({ free: 27, total: 30 });
  expect(availabilityFor(sizes, 'medium')).toEqual({ free: 16, total: 18 });
  expect(availabilityFor(sizes, 'large')).toEqual({ free: 6, total: 6 });
  expect(availabilityFor(sizes, 'xlarge')).toEqual({ free: 0, total: 0 });
  expect(availabilityFor([], 'small')).toEqual({ free: 0, total: 0 });
});

describe('freeFirst', () => {
  const rows = ['a', 'b', 'c', 'd', 'e'];
  test('moves free items up and keeps distance order within each part', () => {
    const free: Record<string, number | undefined> = { a: 0, b: 2, c: undefined, d: 1, e: 0 };
    expect(freeFirst(rows, (id) => free[id])).toEqual(['b', 'd', 'a', 'c', 'e']);
  });
  test('leaves the order alone when nothing is known', () => {
    expect(freeFirst(rows, () => undefined)).toEqual(rows);
  });
  test("doesn't mutate", () => {
    const input = ['x', 'y'];
    freeFirst(input, (id) => (id === 'y' ? 1 : 0));
    expect(input).toEqual(['x', 'y']);
  });
});

describe('size need storage', () => {
  const memory = () => {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
      data,
    };
  };

  test('parses only known needs', () => {
    expect(parseSizeNeed('medium')).toBe('medium');
    expect(parseSizeNeed('huge')).toBeNull();
    expect(parseSizeNeed(null)).toBeNull();
    expect(parseSizeNeed(3)).toBeNull();
  });

  test('round-trips and clears', () => {
    const store = memory();
    writeSizeNeed('large', store);
    expect(store.data.get('ibox.sizeNeed')).toBe('large');
    expect(readSizeNeed(store)).toBe('large');
    writeSizeNeed(null, store);
    expect(store.data.has('ibox.sizeNeed')).toBe(false);
    expect(readSizeNeed(store)).toBeNull();
  });

  test('survives blocked storage', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(readSizeNeed(blocked)).toBeNull();
    expect(() => writeSizeNeed('small', blocked)).not.toThrow();
    expect(readSizeNeed(null)).toBeNull();
  });
});

import { describe, expect, test } from 'bun:test';
import { fillLevel, formatDimensionCm, formatSizeCm, getSizeLabel, sortBySize, totalAvailability } from './boxSize';

const size = (Width: number, High: number, Deep = 470, FreeCount = 0, TotalCount = 0) => ({
  Width,
  High,
  Deep,
  FreeCount,
  TotalCount,
});

describe('formatDimensionCm', () => {
  test('drops the decimal for whole centimetres', () => {
    expect(formatDimensionCm(340)).toBe('34');
    expect(formatDimensionCm(900)).toBe('90');
  });

  test('keeps one decimal otherwise', () => {
    expect(formatDimensionCm(345)).toBe('34.5');
    expect(formatDimensionCm(1234)).toBe('123.4');
  });
});

test('formatSizeCm renders W×H×D in cm', () => {
  expect(formatSizeCm(size(340, 170))).toBe('34×17×47');
  expect(formatSizeCm(size(345, 120, 475))).toBe('34.5×12×47.5');
});

describe('getSizeLabel', () => {
  test('names known sizes', () => {
    expect(getSizeLabel(size(900, 500))).toBe('超大箱');
    expect(getSizeLabel(size(340, 170))).toBe('中箱');
    expect(getSizeLabel(size(140, 170))).toBe('小箱');
  });

  test('is undefined for unknown sizes and depends on orientation', () => {
    expect(getSizeLabel(size(100, 100))).toBeUndefined();
    expect(getSizeLabel(size(170, 340))).toBeUndefined();
  });
});

describe('sortBySize', () => {
  test('orders known sizes largest first', () => {
    const sorted = sortBySize([size(140, 170), size(340, 270), size(900, 500), size(340, 120)]);
    expect(sorted.map(getSizeLabel)).toEqual(['超大箱', '大箱', '薄箱', '小箱']);
  });

  test('puts unknown sizes after known ones, by volume descending', () => {
    const sorted = sortBySize([size(100, 100), size(140, 170), size(200, 200)]);
    expect(sorted.map((s) => `${s.Width}x${s.High}`)).toEqual(['140x170', '200x200', '100x100']);
  });

  test('does not mutate its input', () => {
    const input = [size(140, 170), size(900, 500)];
    sortBySize(input);
    expect(input[0].Width).toBe(140);
  });
});

test('totalAvailability sums free and total compartments', () => {
  expect(totalAvailability([size(340, 170, 470, 2, 10), size(140, 170, 470, 0, 4)])).toEqual({ free: 2, total: 14 });
  expect(totalAvailability([])).toEqual({ free: 0, total: 0 });
});

describe('fillLevel', () => {
  test('full when nothing is free or the size has no lockers', () => {
    expect(fillLevel(0, 10)).toBe('full');
    expect(fillLevel(0, 0)).toBe('full');
  });

  test('low at a fifth or less, free above', () => {
    expect(fillLevel(2, 10)).toBe('low');
    expect(fillLevel(1, 3)).toBe('free');
  });
});

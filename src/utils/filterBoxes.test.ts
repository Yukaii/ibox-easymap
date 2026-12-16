import { describe, expect, test } from 'bun:test';
import { ALL, filterBoxes, listCounties, listRegions, matchesSearch } from './filterBoxes';

const box = (ADMName: string, country: string, city: string, address: string) => ({
  ADMName,
  country,
  city,
  address,
  AllAddress: `${country}${city}${address}`,
});

const boxes = [
  box('台北郵局ｉ郵箱', '臺北市', '中正區', '忠孝西路一段114號'),
  box('信義郵局ｉ郵箱', '臺北市', '信義區', '松仁路100號'),
  box('Family Mart ｉ郵箱', '新北市', '板橋區', '文化路一段1號'),
  box('台中郵局ｉ郵箱', '臺中市', '中區', '民權路86號'),
];

const names = (list: { ADMName: string }[]) => list.map((b) => b.ADMName);

describe('matchesSearch', () => {
  test('an empty or blank term matches everything', () => {
    expect(matchesSearch(boxes[0], '')).toBe(true);
    expect(matchesSearch(boxes[0], '   ')).toBe(true);
  });

  test('matches name, county, district and address, ignoring case', () => {
    expect(matchesSearch(boxes[2], 'family')).toBe(true);
    expect(matchesSearch(boxes[1], '信義區')).toBe(true);
    expect(matchesSearch(boxes[1], '松仁路')).toBe(true);
    expect(matchesSearch(boxes[0], '松仁路')).toBe(false);
  });

  test('matches across the joined full address', () => {
    expect(matchesSearch(boxes[3], '臺中市中區')).toBe(true);
  });
});

describe('filterBoxes', () => {
  test('ALL everywhere returns every box', () => {
    expect(filterBoxes(boxes, { county: ALL, region: ALL, search: '' })).toHaveLength(boxes.length);
  });

  test('filters by county, then region', () => {
    expect(names(filterBoxes(boxes, { county: '臺北市', region: ALL, search: '' }))).toEqual([
      '台北郵局ｉ郵箱',
      '信義郵局ｉ郵箱',
    ]);
    expect(names(filterBoxes(boxes, { county: '臺北市', region: '信義區', search: '' }))).toEqual(['信義郵局ｉ郵箱']);
  });

  test('combines county with search', () => {
    expect(filterBoxes(boxes, { county: '臺北市', region: ALL, search: '民權路' })).toEqual([]);
    expect(names(filterBoxes(boxes, { county: ALL, region: ALL, search: '郵局' }))).toEqual([
      '台北郵局ｉ郵箱',
      '信義郵局ｉ郵箱',
      '台中郵局ｉ郵箱',
    ]);
  });
});

test('listCounties is sorted and unique', () => {
  expect(listCounties(boxes)).toEqual(['新北市', '臺中市', '臺北市']);
});

test('listRegions lists districts of the chosen county only', () => {
  expect(listRegions(boxes, '臺北市')).toEqual(['中正區', '信義區']);
  expect(listRegions(boxes, ALL)).toEqual([]);
  expect(listRegions(boxes, '花蓮縣')).toEqual([]);
});

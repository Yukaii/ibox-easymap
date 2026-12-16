import { describe, expect, test } from 'bun:test';
import type { IBoxBoxLocation } from '../types';
import { inArea, matchesQuery, normalize, searchBoxes, suggestAreas } from './search';

const box = (ADMName: string, country: string, city: string, address: string, extra: Partial<IBoxBoxLocation> = {}): IBoxBoxLocation => ({
  ADMId: ADMName,
  ADMName,
  ADMLocation: '局屋內',
  ADMAlias: ADMName,
  country,
  city,
  address,
  Longitude: '121.5',
  Latitude: '25.0',
  zip: '110',
  AllAddress: `${country}${city}${address}`,
  iBoxGeneration: 4,
  GenerationText: '四代櫃',
  ...extra,
});

const BOXES = [
  box('臺北永春郵局ｉ郵箱', '臺北市', '信義區', '忠孝東路5段466號'),
  box('臺北信義郵局ｉ郵箱', '臺北市', '信義區', '信義路5段7號'),
  box('臺北大安郵局ｉ郵箱', '臺北市', '大安區', '和平東路2段'),
  box('基隆信義郵局ｉ郵箱', '基隆市', '信義區', '信二路'),
  box('新北板橋郵局ｉ郵箱', '新北市', '板橋區', '文化路'),
];

describe('normalize', () => {
  test('folds full-width characters, 台/臺, case and spaces', () => {
    expect(normalize('  台北  ５段 ＩＢＯＸ ')).toBe('臺北 5段 ibox');
    expect(normalize('ｉ郵箱')).toBe('i郵箱');
  });
});

describe('matchesQuery', () => {
  test('matches 台 against 臺 and full-width digits against half-width', () => {
    expect(matchesQuery(BOXES[0], '台北 永春')).toBe(true);
    expect(matchesQuery(BOXES[0], '忠孝東路５段')).toBe(true);
  });
  test('needs every word to match', () => {
    expect(matchesQuery(BOXES[0], '永春 大安')).toBe(false);
  });
  test('an empty query matches everything', () => {
    expect(matchesQuery(BOXES[0], '   ')).toBe(true);
  });
  test('matches the place note and postcode', () => {
    expect(matchesQuery(BOXES[0], '局屋內')).toBe(true);
    expect(matchesQuery(BOXES[0], '110')).toBe(true);
  });
});

describe('suggestAreas', () => {
  test('a district name finds it in every county, the larger first', () => {
    expect(suggestAreas(BOXES, '信義').map(s => [s.area.county, s.area.district, s.count])).toEqual([
      ['臺北市', '信義區', 2],
      ['基隆市', '信義區', 1],
    ]);
  });
  test('a county name gives the county, not each of its districts', () => {
    expect(suggestAreas(BOXES, '台北').map(s => [s.area.county, s.area.district, s.count])).toEqual([['臺北市', undefined, 3]]);
  });
  test('county plus district narrows to one district', () => {
    expect(suggestAreas(BOXES, '臺北市大安').map(s => s.area)).toEqual([{ county: '臺北市', district: '大安區' }]);
  });
  test('counties sort before districts', () => {
    // "北" is in 臺北市 and 新北市 (counties); no district alone contains it
    expect(suggestAreas(BOXES, '北').every(s => s.area.district === undefined)).toBe(true);
  });
  test('nothing for an empty query', () => {
    expect(suggestAreas(BOXES, ' ')).toEqual([]);
  });
});

test('inArea checks county and, when given, district', () => {
  expect(inArea(BOXES[0], { county: '臺北市' })).toBe(true);
  expect(inArea(BOXES[3], { county: '臺北市', district: '信義區' })).toBe(false);
});

test('searchBoxes ranks matches when given a rank', () => {
  const rank = (b: IBoxBoxLocation) => (b.country === '基隆市' ? 0 : 1);
  expect(searchBoxes(BOXES, '信義', rank)[0].ADMName).toBe('基隆信義郵局ｉ郵箱');
  expect(searchBoxes(BOXES, '信義').map(b => b.ADMName)).toHaveLength(3);
});

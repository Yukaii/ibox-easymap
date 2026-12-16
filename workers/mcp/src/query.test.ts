import { describe, expect, test } from 'bun:test';
import { fixtureData } from '../test/helpers';
import { boxResult, cleanPlace, geocode, nearestBoxes, readAreas, searchPlace, sizeCatalogue, sizeRows } from './query';

const data = fixtureData();

describe('cleanPlace', () => {
  test('folds the ways an address is written', () => {
    expect(cleanPlace('106 台北市大安區忠孝東路四段216巷5樓')).toBe('臺北市大安區忠孝東路4段216巷');
    expect(cleanPlace('Zhongxiao East Road Section 4, Taiwan')).toBe('zhongxiao east rd. sec. 4');
    expect(cleanPlace('ＡＢＣ　near 南港')).toBe('abc 南港');
  });
});

describe('readAreas', () => {
  test('Chinese county and district', () => {
    const { counties, districts, rest } = readAreas(data, cleanPlace('臺北市南港區昆陽街'));
    expect([...counties]).toEqual(['臺北市']);
    expect(districts).toEqual([{ county: '臺北市', district: '南港區' }]);
    expect(rest).toBe('昆陽街');
  });

  test('English names, with or without the type words', () => {
    expect(readAreas(data, cleanPlace('Xinyi District, Taipei')).districts).toEqual([{ county: '臺北市', district: '信義區' }]);
    expect(readAreas(data, cleanPlace('banqiao')).districts).toEqual([{ county: '新北市', district: '板橋區' }]);
  });

  test('a district name shared by counties stands for all of them', () => {
    expect(readAreas(data, '信義區').districts).toEqual([
      { county: '臺北市', district: '信義區' },
      { county: '基隆市', district: '信義區' },
    ]);
  });

  test('short or directional districts count only inside a named county', () => {
    expect(readAreas(data, '北區').districts).toEqual([]);
    expect(readAreas(data, cleanPlace('台中市北區')).districts).toEqual([{ county: '臺中市', district: '北區' }]);
    expect(readAreas(data, cleanPlace('Hsinchu City East District')).districts).toEqual([{ county: '新竹市', district: '東區' }]);
  });

  test('a road named after a place is not that place', () => {
    expect(readAreas(data, cleanPlace('Nangang Rd. Sec. 1')).districts).toEqual([]);
  });
});

describe('geocode', () => {
  test('a full address falls back to its road, within the district', () => {
    const found = geocode(data, '台北市大安區忠孝東路四段216巷27弄12號5樓');
    expect(found).toMatchObject({ kind: 'found', precision: 'street', broadened: true, count: 3 });
  });

  test('a box name pins one box', () => {
    const found = geocode(data, '南港高工');
    expect(found).toMatchObject({ kind: 'found', precision: 'box', count: 1 });
    if (found.kind === 'found') expect(found.position).toEqual([121.608124, 25.054525]);
  });

  test('a district is its boxes’ centre', () => {
    expect(geocode(data, 'Xinyi District, Taipei')).toMatchObject({ kind: 'found', precision: 'area', label: '臺北市信義區' });
  });

  test('a county alone, or a road found far apart, asks which one', () => {
    expect(geocode(data, '臺中市')).toMatchObject({ kind: 'ambiguous' });
    expect(geocode(data, '信義區')).toMatchObject({ kind: 'ambiguous', label: '臺北市信義區/基隆市信義區' });
    expect(geocode(data, '中正路')).toMatchObject({ kind: 'ambiguous' });
  });

  test('a bare number is not a place (Taipei 101 is not every No. 101)', () => {
    expect(geocode(data, 'Taipei 101')).toMatchObject({ kind: 'ambiguous', label: '臺北市' });
    expect(geocode(data, '23')).toMatchObject({ kind: 'not-found' });
  });

  test('unknown text is not found', () => {
    expect(geocode(data, 'asdfgh')).toEqual({ kind: 'not-found', searched: 'asdfgh' });
  });
});

describe('searchPlace', () => {
  test('name matches come before address matches', () => {
    const { boxes } = searchPlace(data, '南港');
    expect(boxes[0].ADMName).toContain('南港');
    expect(boxes.length).toBeGreaterThan(3);
  });

  test('English text matches the translations', () => {
    expect(searchPlace(data, 'Kunyang Station').boxes.map((box) => box.ADMId)).toEqual(['1331']);
  });

  test('an area alone returns its boxes', () => {
    const match = searchPlace(data, '板橋區');
    expect(match.searched).toBe('');
    expect(match.boxes.map((box) => box.ADMId).sort()).toEqual(['1041', '1042']);
  });
});

describe('results', () => {
  test('boxResult is bilingual, rounded, and carries both links', () => {
    const box = data.byId.get('1000')!;
    expect(boxResult(box, data, 123.4)).toEqual({
      id: '1000',
      name: '南港玉成國小停車場ｉ郵箱',
      nameEn: 'Nangang Yucheng Elementary School Parking Lot i-Box',
      county: '臺北市',
      district: '南港區',
      address: '臺北市南港區昆陽街23號',
      addressEn: 'No. 23, Kunyang St., Nangang Dist., Taipei City',
      location: '停車場1號出口右側牆面',
      locationEn: 'Wall right of the parking lot Exit 1',
      lat: 25.05333,
      lng: 121.592722,
      generation: 4,
      distanceM: 123,
      url: 'https://ibox.yukai.dev/box/1000/?utm_source=mcp',
      appUrl: 'https://ibox.yukai.dev/?box=1000&utm_source=mcp',
    });
  });

  test('without translations, only the Chinese', () => {
    const result = boxResult(data.byId.get('1000')!, { translations: null });
    expect(result.nameEn).toBeUndefined();
    expect(result.addressEn).toBeUndefined();
  });

  test('nearestBoxes ranks by distance', () => {
    const ranked = nearestBoxes(data, [121.592722, 25.05333], 3);
    expect(ranked.map(({ item }) => item.ADMId)).toEqual(['1000', '1331', '694']);
    expect(ranked[0].meters).toBe(0);
  });

  test('size catalogue and live rows are named in Chinese and English, largest first', () => {
    expect(sizeCatalogue()[0]).toEqual({ name: '超大箱', nameEn: 'Jumbo', cm: '90×50×47' });
    expect(sizeCatalogue()).toHaveLength(8);
    const rows = sizeRows([
      { Deep: 470, Width: 140, High: 170, TotalCount: 12, FreeCount: 11 },
      { Deep: 470, Width: 340, High: 270, TotalCount: 6, FreeCount: 6 },
      { Deep: 400, Width: 300, High: 300, TotalCount: 1, FreeCount: 0 },
    ]);
    expect(rows.map((row) => row.name)).toEqual(['大箱', '小箱', '30×30×40']);
    expect(rows[0]).toEqual({ name: '大箱', nameEn: 'L', cm: '34×27×47', free: 6, total: 6 });
  });
});

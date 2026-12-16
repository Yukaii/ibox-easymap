import { describe, expect, test } from 'bun:test';
import { expandBox, type StoredBox } from '../../src/utils/box';
import { checkSlugs } from './pages';
import { COUNTY_SLUGS, DISTRICT_SLUGS } from './slugs';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const post = (await Bun.file(new URL('../i18n/post-tables.json', import.meta.url)).json()) as { districts: [string, string][] };
const officialDistricts = new Set(post.districts.map(([zh]) => zh));

describe('slugs', () => {
  test('county slugs are valid, unique and don\'t clash with other top-level paths', () => {
    const slugs = Object.values(COUNTY_SLUGS);
    expect(slugs).toHaveLength(22);
    for (const slug of slugs) expect(slug).toMatch(SLUG);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const reserved of ['box', 'assets', 'icons', 'i18n', 'docs']) expect(slugs).not.toContain(reserved);
  });

  test('every county has its districts, with valid slugs unique within the county', () => {
    expect(Object.keys(DISTRICT_SLUGS).sort()).toEqual(Object.keys(COUNTY_SLUGS).sort());
    for (const [county, districts] of Object.entries(DISTRICT_SLUGS)) {
      const slugs = Object.values(districts);
      for (const slug of slugs) expect(slug).toMatch(SLUG);
      expect(new Set(slugs).size).toBe(slugs.length);
      for (const district of Object.keys(districts)) expect(officialDistricts.has(county + district)).toBe(true);
    }
  });

  test('a few known URLs stay put', () => {
    expect(COUNTY_SLUGS['臺北市']).toBe('taipei');
    expect(DISTRICT_SLUGS['臺北市']['大安區']).toBe('da-an');
    expect(DISTRICT_SLUGS['新北市']['板橋區']).toBe('banqiao');
    expect(DISTRICT_SLUGS['臺南市']['中西區']).toBe('west-central');
    expect(COUNTY_SLUGS['新竹市']).toBe('hsinchu-city');
  });

  test('a district missing from the map fails with a clear message', () => {
    expect(() => checkSlugs([{ country: '臺北市', city: '大安區' }])).not.toThrow();
    expect(() => checkSlugs([{ country: '臺北市', city: '新區' }])).toThrow(/district 臺北市新區.*scripts\/seo\/slugs\.ts/);
    expect(() => checkSlugs([{ country: '火星市', city: '東區' }])).toThrow(/county 火星市/);
  });
});

// Only where the data has been dumped (bun run dump-data); CI tests run before that
const data = Bun.file(new URL('../../public/ibox-boxes.json', import.meta.url));
test.if(await data.exists())('every county and district in the dumped data has a slug', async () => {
  const boxes = ((await data.json()) as StoredBox[]).map(expandBox);
  expect(() => checkSlugs(boxes)).not.toThrow();
});

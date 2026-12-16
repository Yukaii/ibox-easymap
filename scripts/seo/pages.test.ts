import { describe, expect, test } from 'bun:test';
import { zhTW } from '../../src/i18n/messages/zh-TW';
import type { IBoxBoxLocation } from '../../src/types';
import { formatSizeCm, KNOWN_SIZE_KEYS } from '../../src/utils/boxSize';
import { buildSite, distanceLabel, PAGES_UPDATED, pageLastmod, type Page } from './pages';
import { COUNTY_SLUGS } from './slugs';
import { PRIVACY_UPDATED } from './privacy';
import { ORIGIN } from './template';

const box = (over: Partial<IBoxBoxLocation> & Pick<IBoxBoxLocation, 'ADMId' | 'ADMName' | 'country' | 'city'>): IBoxBoxLocation => {
  const base = { ADMLocation: '大門左側', address: '市府路1號', Longitude: '121.5645', Latitude: '25.0375', zip: '110204', iBoxGeneration: 4, ...over };
  return { ...base, AllAddress: `${base.country}${base.city}${base.address}` };
};

const FIXTURE: IBoxBoxLocation[] = [
  box({ ADMId: '1', ADMName: '臺北市府郵局寄件ｉ郵箱', country: '臺北市', city: '信義區' }),
  // Same coordinates as 1 (寄件/取件 pairs), no on-site location, no generation, no zip
  box({ ADMId: '2', ADMName: '臺北市府郵局取件ｉ郵箱', country: '臺北市', city: '信義區', ADMLocation: null as unknown as string, iBoxGeneration: 0, zip: '' }),
  box({ ADMId: '3', ADMName: '大安森林公園 <B>&ｉ郵箱', country: '臺北市', city: '大安區', address: '新生南路2段1號', Longitude: '121.5357', Latitude: '25.0300', iBoxGeneration: 3 }),
  box({ ADMId: '4', ADMName: '板橋車站ｉ郵箱', country: '新北市', city: '板橋區', address: '縣民大道2段7號', Longitude: '121.4637', Latitude: '25.0142' }),
  // Unparseable coordinates: no nearby list, no directions, no geo
  box({ ADMId: '5', ADMName: '座標錯誤ｉ郵箱', country: '新北市', city: '板橋區', Longitude: '', Latitude: 'x' }),
];

const site = buildSite(FIXTURE, '2027-01-02');
const page = (path: string): Page => {
  const found = site.pages.find((p) => p.path === path);
  if (!found) throw new Error(`no page ${path}`);
  return found;
};
const title = (html: string) => html.match(/<title>(.*?)<\/title>/)?.[1];
const canonical = (html: string) => html.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
const jsonLd = (html: string) => {
  const raw = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1];
  if (!raw) throw new Error('no JSON-LD');
  // biome-ignore lint/suspicious/noExplicitAny: walking parsed JSON-LD
  type Node = Record<string, any>;
  return JSON.parse(raw) as { '@context': string; '@graph': Node[] };
};

describe('buildSite', () => {
  test('writes a page per county, district and box, and the privacy policy', () => {
    expect(site.pages.map((p) => p.path).sort()).toEqual(
      ['/taipei/', '/taipei/xinyi/', '/taipei/da-an/', '/new-taipei/', '/new-taipei/banqiao/', '/box/1/', '/box/2/', '/box/3/', '/box/4/', '/box/5/', '/privacy/'].sort(),
    );
  });

  test('every page has a title, description, its own canonical URL and Open Graph tags', () => {
    for (const { path, html } of site.pages) {
      expect(html.startsWith('<!doctype html><html lang="zh-TW">')).toBe(true);
      expect(title(html)?.length).toBeGreaterThan(5);
      expect(html).toMatch(/<meta name="description" content="[^"]{20,}">/);
      expect(canonical(html)).toBe(ORIGIN + path);
      expect(html).toContain(`<meta property="og:url" content="${ORIGIN}${path}">`);
      expect(html).toContain(`<meta property="og:image" content="${ORIGIN}/og-image.png">`);
    }
  });

  test('no page says undefined or NaN, and box text is escaped', () => {
    for (const { html } of site.pages) {
      expect(html).not.toMatch(/undefined|NaN|\bnull\b|\[object /);
      expect(html).not.toContain('<B>');
    }
    expect(page('/box/3/').html).toContain('大安森林公園 &lt;B&gt;&amp;ｉ郵箱');
  });

  test('titles target "<district> i郵箱" and "<name>" searches', () => {
    expect(title(page('/taipei/').html)).toBe('臺北市 i郵箱位置｜3 座ｉ郵箱、2 個區地址查詢');
    expect(title(page('/taipei/xinyi/').html)).toBe('信義區 i郵箱｜臺北市信義區 2 座ｉ郵箱位置與地址');
    expect(title(page('/box/1/').html)).toBe('臺北市府郵局寄件ｉ郵箱｜臺北市信義區 i郵箱地址、尺寸與即時空格');
  });

  test('a box page has its facts, the app link, directions and the nearest boxes', () => {
    const { html } = page('/box/1/');
    expect(html).toContain('110204 臺北市信義區市府路1號');
    expect(html).toContain('<dd>大門左側</dd>');
    expect(html).toContain('<dd>四代櫃</dd>');
    expect(html).toContain('href="/?box=1"');
    expect(html).toContain('https://www.google.com/maps/dir/?api=1&amp;destination=25.0375,121.5645');
    expect(html).toContain('https://maps.apple.com/?daddr=');
    // The pair at the same spot first, then by distance; the box without coordinates isn't listed
    const nearby = [...html.matchAll(/<a class="name" href="\/box\/(\d+)\/">/g)].map((m) => m[1]);
    expect(nearby).toEqual(['2', '3', '4']);
    expect(html).toContain('同一地點');
    // Breadcrumbs: 首頁 › 縣市 › 區 › 箱
    expect([...html.matchAll(/<li><a href="([^"]+)"/g)].slice(0, 4).map((m) => m[1])).toEqual(['/', '/taipei/', '/taipei/xinyi/', '/box/1/']);
  });

  test('a box page without location, generation or coordinates says so instead', () => {
    expect(page('/box/2/').html).toContain('<dt>現場位置</dt><dd>未提供</dd>');
    expect(page('/box/2/').html).toContain('<dt>櫃型</dt><dd>未標示</dd>');
    const broken = page('/box/5/').html;
    expect(broken).not.toContain('maps/dir');
    expect(broken).not.toContain('附近的 i郵箱');
    expect(jsonLd(broken)['@graph'][1].geo).toBeUndefined();
  });

  test('county and district pages list their areas and boxes and answer from the data', () => {
    const county = page('/taipei/').html;
    expect(county).toContain('href="/taipei/xinyi/">信義區<span>2 座</span>');
    expect(county).toContain('臺北市共有 3 座ｉ郵箱，分布在 2 個區；最多的是信義區（2 座）、大安區（1 座）');
    expect(county).toContain('四代櫃 1 座、三代櫃 1 座、未標示 1 座');
    expect(county).not.toMatch(/24 ?小時|全天/);
    const district = page('/new-taipei/banqiao/').html;
    expect(district).toContain('href="/box/4/"');
    expect(district).toContain('href="/box/5/"');
    // Sibling districts are cross-linked; a county with one district has none
    expect(page('/taipei/xinyi/').html).toContain('href="/taipei/da-an/"');
    expect(district).not.toContain('其他區');
    // 縣 are divided into 鄉鎮市
    expect(buildSite([box({ ADMId: '9', ADMName: '宜蘭ｉ郵箱', country: '宜蘭縣', city: '宜蘭市' })], null).pages[0].html).toContain('1 個鄉鎮市');
  });

  test('the size table comes from utils/boxSize.ts', () => {
    const { html } = page('/taipei/');
    for (const key of KNOWN_SIZE_KEYS) {
      const [Width, High, Deep] = key.split('x').map(Number);
      expect(html).toContain(`<td>${zhTW.sizes[key]}</td><td class="num">${formatSizeCm({ Width, High, Deep })}</td>`);
    }
  });

  test('the footer links every county with boxes and shows the data date', () => {
    const { html } = page('/box/4/');
    expect(html).toContain('<a href="/taipei/">臺北市</a>');
    expect(html).toContain('<a href="/new-taipei/">新北市</a>');
    expect(html).not.toContain('href="/yilan/"');
    expect(html).toContain('<time datetime="2027-01-02">2027-01-02</time>');
    expect(buildSite(FIXTURE, null).pages[0].html).not.toContain('據點資料更新');
  });
});

describe('JSON-LD', () => {
  test('is valid JSON with a BreadcrumbList matching the breadcrumbs on every page', () => {
    for (const { html } of site.pages) {
      const ld = jsonLd(html);
      expect(ld['@context']).toBe('https://schema.org');
      const crumbs = ld['@graph'][0];
      expect(crumbs['@type']).toBe('BreadcrumbList');
      crumbs.itemListElement.forEach((item: Record<string, unknown>, index: number) => {
        expect(item).toMatchObject({ '@type': 'ListItem', position: index + 1 });
        expect(String(item.item).startsWith(`${ORIGIN}/`)).toBe(true);
      });
    }
  });

  test('a box page is a Place with a PostalAddress and geo', () => {
    const place = jsonLd(page('/box/1/').html)['@graph'][1];
    expect(place).toEqual({
      '@type': 'Place',
      '@id': `${ORIGIN}/box/1/#place`,
      name: '臺北市府郵局寄件ｉ郵箱',
      url: `${ORIGIN}/box/1/`,
      description: '現場位置：大門左側',
      address: { '@type': 'PostalAddress', streetAddress: '市府路1號', addressLocality: '信義區', addressRegion: '臺北市', postalCode: '110204', addressCountry: 'TW' },
      geo: { '@type': 'GeoCoordinates', latitude: 25.0375, longitude: 121.5645 },
      hasMap: 'https://www.google.com/maps/dir/?api=1&destination=25.0375,121.5645',
    });
  });

  test('indexes are ItemLists of their pages', () => {
    const list = jsonLd(page('/taipei/xinyi/').html)['@graph'][1];
    expect(list['@type']).toBe('ItemList');
    expect(list.numberOfItems).toBe(2);
    expect(list.itemListElement.map((item: { url: string }) => item.url)).toEqual([`${ORIGIN}/box/2/`, `${ORIGIN}/box/1/`]);
    expect(jsonLd(page('/taipei/').html)['@graph'][1].itemListElement[0].url).toBe(`${ORIGIN}/taipei/da-an/`);
  });

  test('text can\'t close the script tag', () => {
    const raw = page('/box/3/').html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1];
    expect(raw).not.toContain('<B>');
    expect(raw).toContain('\\u003cB>');
  });
});

describe('sitemap', () => {
  test('lists the homepage and every page once: the data date as lastmod, PRIVACY_UPDATED for /privacy/', () => {
    const entries = [...site.sitemap.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1], m[2]]);
    const locs = entries.map(([loc]) => loc);
    expect(locs).toEqual([`${ORIGIN}/`, ...site.pages.map((p) => ORIGIN + p.path)]);
    expect(new Set(locs).size).toBe(locs.length);
    expect(Object.fromEntries(entries)[`${ORIGIN}/privacy/`]).toBe(PRIVACY_UPDATED);
    expect(new Set(entries.filter(([loc]) => loc !== `${ORIGIN}/privacy/`).map(([, lastmod]) => lastmod))).toEqual(new Set(['2027-01-02']));
    expect(site.sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')).toBe(true);
  });

  test('lastmod is the later of the data date and PAGES_UPDATED, never the build date', () => {
    expect(pageLastmod('2099-01-01')).toBe('2099-01-01');
    expect(pageLastmod('2000-01-01')).toBe(PAGES_UPDATED);
    expect(pageLastmod(null)).toBe(PAGES_UPDATED);
    expect(buildSite(FIXTURE, null).lastmod).toBe(PAGES_UPDATED);
  });
});

test('distanceLabel', () => {
  expect(distanceLabel(0)).toBe('同一地點');
  expect(distanceLabel(342)).toBe('340 公尺');
  expect(distanceLabel(1234)).toBe('1.2 公里');
});

describe('kept in sync', () => {
  test('the homepage <noscript> links every county page', async () => {
    const html = await Bun.file(new URL('../../index.html', import.meta.url)).text();
    const noscript = html.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1] ?? '';
    for (const [county, slug] of Object.entries(COUNTY_SLUGS)) expect(noscript).toContain(`<a href="/${slug}/">${county} i郵箱</a>`);
  });

  test('llms.txt lists every county slug and the size table', async () => {
    const llms = await Bun.file(new URL('../../public/llms.txt', import.meta.url)).text();
    expect(llms).toContain(`Slugs: ${Object.values(COUNTY_SLUGS).join(', ')}.`);
    for (const key of KNOWN_SIZE_KEYS) {
      const [Width, High, Deep] = key.split('x').map(Number);
      expect(llms).toContain(`${zhTW.sizes[key]} ${formatSizeCm({ Width, High, Deep })}`);
    }
  });

  test('index.html and the zh-TW messages share the meta description', async () => {
    const html = await Bun.file(new URL('../../index.html', import.meta.url)).text();
    expect(html).toContain(`<meta name="description" content="${zhTW.description}" />`);
  });
});

// The real data, where it has been dumped (bun run dump-data); CI's tests run before that
const data = Bun.file(new URL('../../public/ibox-boxes.json', import.meta.url));
test.if(await data.exists())('the dumped data builds, with no undefined or NaN anywhere', async () => {
  const { expandBox } = await import('../../src/utils/box');
  const boxes = ((await data.json()) as Parameters<typeof expandBox>[0][]).map(expandBox);
  const real = buildSite(boxes, '2026-12-16');
  expect(real.pages.length).toBeGreaterThan(boxes.length);
  for (const { html } of real.pages) expect(html).not.toMatch(/undefined|NaN|\[object /);
  // index.html and the descriptions say "2,300 多座"
  expect(boxes.length).toBeGreaterThanOrEqual(2300);
  expect(boxes.length).toBeLessThan(2400);
});

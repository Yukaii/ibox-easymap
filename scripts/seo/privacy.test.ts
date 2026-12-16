import { describe, expect, test } from 'bun:test';
import type { IBoxBoxLocation } from '../../src/types';
import { EVENTS } from '../../src/utils/analytics';
import { buildSite } from './pages';
import { PRIVACY_PATH, PRIVACY_UPDATED } from './privacy';

const box = (id: string, city: string): IBoxBoxLocation => ({
  ADMId: id,
  ADMName: `測試${id}ｉ郵箱`,
  ADMLocation: '大門左側',
  country: '臺北市',
  city,
  address: '市府路1號',
  AllAddress: `臺北市${city}市府路1號`,
  Longitude: '121.5645',
  Latitude: '25.0375',
  zip: '110204',
  iBoxGeneration: 4,
});
const FIXTURE = [box('1', '信義區'), box('2', '大安區')];
const GA = 'G-TEST123456';

const withGa = buildSite(FIXTURE, '2027-01-02', GA);
const withoutGa = buildSite(FIXTURE, '2027-01-02');
const privacy = withGa.pages.find((page) => page.path === PRIVACY_PATH)!;
const text = (html: string) => html.replace(/<[^>]+>/g, '');

describe('/privacy/', () => {
  test('is written, Chinese first and English below at #en', () => {
    expect(privacy).toBeDefined();
    const zh = privacy.html.indexOf('<article id="zh"');
    const en = privacy.html.indexOf('<article id="en"');
    expect(zh).toBeGreaterThan(0);
    expect(en).toBeGreaterThan(zh);
    expect(privacy.html).toContain(`<time datetime="${PRIVACY_UPDATED}">`);
  });

  test('loads no analytics and no script but the theme, even when the site has analytics', () => {
    expect(privacy.html).not.toContain('googletagmanager');
    expect(privacy.html).not.toContain('gtag');
    const scripts = [...privacy.html.matchAll(/<script(?: [^>]*)?>/g)].map((m) => m[0]);
    expect(scripts).toEqual(['<script>', '<script type="application/ld+json">']);
  });

  // The page must say exactly what analytics.ts sends: adding an event, a parameter or a value
  // without describing it fails here (and in the type check, through EVENT_TEXT).
  test('names every analytics event, parameter and value, in both languages', () => {
    const [zh, en] = privacy.html.split('<article id="en"');
    for (const [name, params] of Object.entries(EVENTS)) {
      for (const half of [zh, en]) {
        expect(half).toContain(`<code>${name}</code>`);
        for (const [param, values] of Object.entries(params as Record<string, readonly string[]>)) {
          expect(half).toContain(`<code>${param}</code>`);
          for (const value of values) expect(text(half)).toContain(value);
        }
      }
    }
  });

  test('lists every storage key AGENTS.md documents', async () => {
    const agents = await Bun.file(new URL('../../AGENTS.md', import.meta.url)).text();
    const line = agents.split('\n').find((l) => l.includes('**Storage keys**')) ?? '';
    const keys = [...line.matchAll(/(?:local|session)Storage(?:\['([^']+)'\]|\.([\w.]+))/g)].map((m) => m[1] ?? m[2]);
    expect(keys.length).toBeGreaterThanOrEqual(7);
    for (const key of keys) expect(privacy.html).toContain(`<code>${key}</code>`);
  });

  test('names every third party the browser talks to', () => {
    for (const host of ['GitHub Pages', 'CARTO', 'ibox-api.yukai.dev', 'ezpost.post.gov.tw', 'Google Analytics', 'Google 地圖', 'Apple Maps']) {
      expect(privacy.html).toContain(host);
    }
  });

  test('describes the MCP server in both languages', () => {
    const [zh, en] = privacy.html.split('<article id="en"');
    for (const half of [zh, en]) {
      expect(half).toContain('mcp.ibox.yukai.dev');
      expect(half).toContain('<code>utm_source=mcp</code>');
    }
  });

  test('is in the sitemap with PRIVACY_UPDATED as lastmod', () => {
    expect(withGa.sitemap).toContain(`<loc>https://ibox.yukai.dev${PRIVACY_PATH}</loc><lastmod>${PRIVACY_UPDATED}</lastmod>`);
  });
});

describe('static pages and analytics', () => {
  test('every page footer links the privacy policy', () => {
    for (const page of withGa.pages) expect(page.html).toMatch(/<footer>[\s\S]*<a href="\/privacy\/">隱私權政策<\/a>/);
  });

  test('county, district and box pages carry the tag, labelled with their kind, only when an ID is set', () => {
    for (const page of withGa.pages.filter((p) => p.path !== PRIVACY_PATH)) {
      expect(page.html).toContain(`gtag/js?id=${GA}`);
      const kind = page.path.startsWith('/box/') ? 'box' : page.path.split('/').length === 3 ? 'county' : 'district';
      expect(page.html).toContain(`"content_group":"${kind}"`);
    }
    for (const page of withoutGa.pages) {
      expect(page.html).not.toContain('googletagmanager');
      expect(page.html).not.toContain('gtag');
    }
  });

  test('directions links on box pages are marked to stay out of outbound-click tracking', () => {
    const boxPage = withGa.pages.find((p) => p.path === '/box/1/')!;
    const links = [...boxPage.html.matchAll(/<a [^>]*href="https:\/\/(?:www\.google\.com\/maps|maps\.apple\.com)[^>]*>/g)].map((m) => m[0]);
    expect(links).toHaveLength(2);
    expect(links[0]).toContain('data-directions="google"');
    expect(links[1]).toContain('data-directions="apple"');
  });

  test('the homepage <noscript> links the privacy policy', async () => {
    const html = await Bun.file(new URL('../../index.html', import.meta.url)).text();
    expect(html.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1]).toContain('<a href="/privacy/">');
  });
});

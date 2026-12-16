/**
 * The static, search-indexable pages (written into dist/ by scripts/prerender.ts): one per county,
 * one per district and one per box, plus the sitemap. Pure: boxes and the data date in, HTML out.
 * Everything a page says comes from the box data or utils/boxSize.ts; nothing here may claim what
 * the data doesn't hold (opening hours, which sizes a given box has, availability).
 */
import { zhTW as zh } from '../../src/i18n/messages/zh-TW';
import type { IBoxBoxLocation } from '../../src/types';
import { shortName } from '../../src/utils/box';
import { formatDimensionCm, formatSizeCm, KNOWN_SIZE_KEYS } from '../../src/utils/boxSize';
import { boxLngLat, type LngLat, nearestFirst, roundDistance } from '../../src/utils/geo';
import { appleDirectionsUrl, googleDirectionsUrl } from '../../src/utils/links';
import { PRIVACY_UPDATED, privacyPage } from './privacy';
import { COUNTY_SLUGS, DISTRICT_SLUGS } from './slugs';
import { type Crumb, escapeHtml, ORIGIN, renderDocument, type SiteContext } from './template';

/**
 * Last change to what the static pages say or how they're laid out (not their data). A page's
 * sitemap <lastmod> is the later of this and the data's date, never the build date: a date that
 * moves on every deploy teaches Google to ignore <lastmod>. Bump it when a change alters the pages.
 */
export const PAGES_UPDATED = '2026-12-16';

export interface Page {
  path: string;
  html: string;
}

export interface Site {
  pages: Page[];
  sitemap: string;
  /** The <lastmod> every URL got */
  lastmod: string;
}

const collator = new Intl.Collator('zh-TW');
const num = (n: number) => n.toLocaleString('zh-TW');
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NEARBY = 5;
const SITE_HOME = 'ｉ郵箱地圖';

export const countyPath = (county: string) => `/${COUNTY_SLUGS[county]}/`;
export const districtPath = (county: string, district: string) => `/${COUNTY_SLUGS[county]}/${DISTRICT_SLUGS[county][district]}/`;
export const boxPath = (box: Pick<IBoxBoxLocation, 'ADMId'>) => `/box/${encodeURIComponent(box.ADMId)}/`;
/** The app, opened on this box (src/lib/incomingLink.ts reads `?box=`) */
export const appBoxUrl = (box: Pick<IBoxBoxLocation, 'ADMId'>) => `/?box=${encodeURIComponent(box.ADMId)}`;

/** 縣 are divided into 鄉鎮市, the cities into 區. */
const unitOf = (county: string) => (county.endsWith('縣') ? '鄉鎮市' : '區');

export function generationLabel(generation: number): string | null {
  return generation > 0 ? zh.generation(generation) : null;
}

/** "350 公尺", "1.2 公里", or 同一地點 for boxes at the same coordinates (寄件/取件 pairs). */
export function distanceLabel(meters: number): string {
  if (meters < 5) return '同一地點';
  const { value, unit } = roundDistance(meters);
  return `${value} ${unit === 'm' ? '公尺' : '公里'}`;
}

/** The later of two YYYY-MM-DD dates (null = none). */
export function pageLastmod(dataDate: string | null, pagesUpdated = PAGES_UPDATED): string {
  return dataDate && dataDate > pagesUpdated ? dataDate : pagesUpdated;
}

export function sitemapXml(entries: { path: string; lastmod: string }[]): string {
  const urls = entries.map(({ path, lastmod }) => `<url><loc>${ORIGIN}${escapeHtml(path)}</loc><lastmod>${lastmod}</lastmod></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

/** Throws, naming every county or district without a slug (scripts/seo/slugs.ts). */
export function checkSlugs(boxes: readonly Pick<IBoxBoxLocation, 'country' | 'city'>[]): void {
  const missing = new Set<string>();
  for (const box of boxes) {
    const county = COUNTY_SLUGS[box.country];
    if (!county || !SLUG.test(county)) missing.add(`county ${box.country}`);
    else {
      const district = DISTRICT_SLUGS[box.country]?.[box.city];
      if (!district || !SLUG.test(district)) missing.add(`district ${box.country}${box.city}`);
    }
  }
  if (missing.size > 0) {
    throw new Error(
      `No URL slug for ${[...missing].join(', ')}. Add it to scripts/seo/slugs.ts (from Chunghwa Post's romanisation in scripts/i18n/post-tables.json); never change existing slugs.`,
    );
  }
}

// ---- Shared sections ----

function sizeTable(): string {
  const rows = KNOWN_SIZE_KEYS.map((key) => {
    const [Width, High, Deep] = key.split('x').map(Number);
    return `<tr><td>${zh.sizes[key]}</td><td class="num">${formatSizeCm({ Width, High, Deep })}</td></tr>`;
  }).join('');
  return `<table><caption>寬×高×深（公分）</caption><thead><tr><th scope="col">箱格</th><th scope="col">尺寸</th></tr></thead><tbody>${rows}</tbody></table>`;
}

const DEPTHS = new Set(KNOWN_SIZE_KEYS.map((key) => key.split('x')[2]));
const SIZE_INTRO = `ｉ郵箱的箱格依寬、高、深分為以下 ${KNOWN_SIZE_KEYS.length} 種${DEPTHS.size === 1 ? `，深度都是 ${formatDimensionCm(Number([...DEPTHS][0]))} 公分` : ''}。`;
/** Which sizes a box has comes only from the live query, so the pages never say it. */
const SIZE_ANSWER = `<p>${SIZE_INTRO}各座ｉ郵箱的箱格配置不同，想知道某一座有哪些尺寸、現在有沒有空格，請在地圖上點選它查看即時箱格。</p>`;
const BOX_SIZE_ANSWER = `<p>${SIZE_INTRO}這座ｉ郵箱有哪些尺寸、現在各有幾格空格，請按「查看即時空格」。</p>`;

function generationSummary(boxes: readonly IBoxBoxLocation[]): string {
  const counts = new Map<number, number>();
  for (const box of boxes) if (box.iBoxGeneration > 0) counts.set(box.iBoxGeneration, (counts.get(box.iBoxGeneration) ?? 0) + 1);
  const parts = [...counts]
    .sort(([a], [b]) => b - a)
    .map(([generation, count]) => `${generationLabel(generation)} ${num(count)} 座`);
  const unknown = boxes.length - [...counts.values()].reduce((a, b) => a + b, 0);
  if (unknown > 0) parts.push(`未標示 ${num(unknown)} 座`);
  return parts.join('、');
}

function boxCard(box: IBoxBoxLocation, showArea = false): string {
  const generation = generationLabel(box.iBoxGeneration);
  const location = box.ADMLocation?.trim();
  return `<li><a class="name" href="${boxPath(box)}">${escapeHtml(box.ADMName)}</a>${generation ? `<span class="tag">${generation}</span>` : ''}<p>${escapeHtml(showArea ? box.AllAddress : box.address)}</p>${location ? `<p class="muted">${escapeHtml(location)}</p>` : ''}</li>`;
}

function itemListLd(name: string, items: { name: string; path: string }[]) {
  return {
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, url: ORIGIN + item.path })),
  };
}

const openMapButton = (label: string, href = '/') => `<div class="actions"><a class="btn primary" href="${href}">${escapeHtml(label)}</a></div>`;

// ---- Pages ----

interface Area {
  county: string;
  district: string;
  boxes: IBoxBoxLocation[];
}

function countyPage(county: string, areas: Area[], site: SiteContext): Page {
  const unit = unitOf(county);
  const boxes = areas.flatMap((area) => area.boxes);
  const path = countyPath(county);
  const byCount = [...areas].sort((a, b) => b.boxes.length - a.boxes.length || collator.compare(a.district, b.district));
  const top = byCount.slice(0, 3).map((area) => `${area.district}（${num(area.boxes.length)} 座）`);
  const crumbs: Crumb[] = [{ name: SITE_HOME, path: '/' }, { name: county, path }];
  const title = `${county} i郵箱位置｜${num(boxes.length)} 座ｉ郵箱、${num(areas.length)} 個${unit}地址查詢`;
  const description = `${county}共有 ${num(boxes.length)} 座中華郵政ｉ郵箱，分布在${byCount
    .slice(0, 5)
    .map((area) => area.district)
    .join('、')}等 ${num(areas.length)} 個${unit}。依${unit}查看每座 i郵箱的名稱、地址、現場位置與櫃型，或開啟地圖查詢即時空格。`;
  const links = areas
    .map((area) => `<li><a href="${districtPath(county, area.district)}">${escapeHtml(area.district)}<span>${num(area.boxes.length)} 座</span></a></li>`)
    .join('');
  const main = [
    `<h1>${escapeHtml(county)} i郵箱位置與地址</h1>`,
    `<p>${escapeHtml(description)}</p>`,
    openMapButton("開啟 i郵箱地圖，查詢即時空格"),
    `<h2>${county}各${unit}的 i郵箱</h2>`,
    `<nav aria-label="${county}各${unit}"><ul class="areas">${links}</ul></nav>`,
    `<h2>常見問題</h2>`,
    `<h3>${county}有幾個 i郵箱？</h3>`,
    `<p>依中華郵政公開的據點資料，${county}共有 ${num(boxes.length)} 座ｉ郵箱，分布在 ${num(areas.length)} 個${unit}；最多的是${top.join('、')}。</p>`,
    `<h3>${county}的 i郵箱是幾代櫃？</h3>`,
    `<p>${generationSummary(boxes)}。</p>`,
    `<h3>i郵箱尺寸有哪些？</h3>`,
    SIZE_ANSWER,
    sizeTable(),
    `<h3>怎麼知道 i郵箱還有沒有空格？</h3>`,
    `<p>在<a href="/">ｉ郵箱地圖</a>點選任一座ｉ郵箱，就會向中華郵政查詢它各尺寸箱格目前的空格數；也可以先選擇需要的箱格大小，附近有空格的ｉ郵箱會排在前面。</p>`,
  ].join('');
  return {
    path,
    html: renderDocument(
      {
        kind: 'county',
        path,
        title,
        description,
        crumbs,
        jsonLd: [itemListLd(`${county}各${unit}的 i郵箱`, areas.map((area) => ({ name: `${county}${area.district}`, path: districtPath(county, area.district) })))],
      },
      site,
      main,
    ),
  };
}

function districtPage(area: Area, siblings: Area[], site: SiteContext): Page {
  const { county, district, boxes } = area;
  const unit = unitOf(county);
  const place = `${county}${district}`;
  const path = districtPath(county, district);
  const crumbs: Crumb[] = [
    { name: SITE_HOME, path: '/' },
    { name: county, path: countyPath(county) },
    { name: district, path },
  ];
  const title = `${district} i郵箱｜${place} ${num(boxes.length)} 座ｉ郵箱位置與地址`;
  const names = boxes.slice(0, 3).map((box) => shortName(box.ADMName));
  const description = `${place}共有 ${num(boxes.length)} 座中華郵政ｉ郵箱${names.length ? `，包括${names.join('、')}${boxes.length > names.length ? '等' : ''}` : ''}。查看每座的地址、現場位置與櫃型，或開啟地圖查詢即時空格與路線。`;
  const others = siblings
    .filter((other) => other.district !== district)
    .map((other) => `<li><a href="${districtPath(county, other.district)}">${escapeHtml(other.district)}<span>${num(other.boxes.length)} 座</span></a></li>`)
    .join('');
  const main = [
    `<h1>${escapeHtml(place)} i郵箱位置與地址</h1>`,
    `<p>${escapeHtml(description)}</p>`,
    openMapButton("開啟 i郵箱地圖，查詢即時空格"),
    `<h2>${escapeHtml(district)}的 ${num(boxes.length)} 座 i郵箱</h2>`,
    `<ol class="cards">${boxes.map((box) => boxCard(box)).join('')}</ol>`,
    `<h2>常見問題</h2>`,
    `<h3>${escapeHtml(district)}有幾個 i郵箱？</h3>`,
    `<p>依中華郵政公開的據點資料，${escapeHtml(place)}共有 ${num(boxes.length)} 座ｉ郵箱（${generationSummary(boxes)}），完整名稱與地址列在上方。</p>`,
    `<h3>i郵箱尺寸有哪些？</h3>`,
    SIZE_ANSWER,
    sizeTable(),
    others ? `<h2>${escapeHtml(county)}其他${unit}</h2><nav aria-label="${escapeHtml(county)}其他${unit}"><ul class="areas">${others}</ul></nav>` : '',
  ].join('');
  return {
    path,
    html: renderDocument(
      {
        kind: 'district',
        path,
        title,
        description,
        crumbs,
        jsonLd: [itemListLd(`${place}的 i郵箱`, boxes.map((box) => ({ name: box.ADMName, path: boxPath(box) })))],
      },
      site,
      main,
    ),
  };
}

function boxPage(box: IBoxBoxLocation, nearby: { item: IBoxBoxLocation; meters: number }[], position: LngLat | null, site: SiteContext): Page {
  const path = boxPath(box);
  const place = `${box.country}${box.city}`;
  const generation = generationLabel(box.iBoxGeneration);
  const location = box.ADMLocation?.trim() || null;
  const crumbs: Crumb[] = [
    { name: SITE_HOME, path: '/' },
    { name: box.country, path: countyPath(box.country) },
    { name: box.city, path: districtPath(box.country, box.city) },
    { name: shortName(box.ADMName), path },
  ];
  const title = `${box.ADMName}｜${place} i郵箱地址、尺寸與即時空格`;
  const description = `${box.ADMName}位於${box.AllAddress}${location ? `（${location}）` : ''}${generation ? `，${generation}` : ''}。查看箱格尺寸、即時可用空格、路線導航與附近的ｉ郵箱。`;
  const facts = [
    ['地址', `${box.zip ? `${escapeHtml(box.zip)} ` : ''}${escapeHtml(box.AllAddress)}`],
    ['現場位置', location ? escapeHtml(location) : '未提供'],
    ['櫃型', generation ?? '未標示'],
    ['所在地區', `<a href="${countyPath(box.country)}">${escapeHtml(box.country)}</a> <a href="${districtPath(box.country, box.city)}">${escapeHtml(box.city)}</a>`],
  ]
    .map(([term, value]) => `<dt>${term}</dt><dd>${value}</dd>`)
    .join('');
  const directions = position
    ? // data-directions: kept from gtag.js's outbound-click listener (scripts/analytics.ts)
      `<a class="btn" href="${escapeHtml(googleDirectionsUrl(position))}" rel="nofollow" data-directions="google">Google 地圖導航</a><a class="btn" href="${escapeHtml(appleDirectionsUrl(position, box.ADMName))}" rel="nofollow" data-directions="apple">Apple 地圖導航</a>`
    : '';
  const nearbyHtml = nearby.length
    ? `<h2>附近的 i郵箱</h2><ol class="cards">${nearby
        .map(
          ({ item, meters }) =>
            `<li><a class="name" href="${boxPath(item)}">${escapeHtml(item.ADMName)}</a><span class="tag">${distanceLabel(meters)}</span><p>${escapeHtml(item.AllAddress)}</p>${item.ADMLocation?.trim() ? `<p class="muted">${escapeHtml(item.ADMLocation.trim())}</p>` : ''}</li>`,
        )
        .join('')}</ol><p class="muted">距離為直線距離。<a href="${districtPath(box.country, box.city)}">${escapeHtml(box.city)}所有 i郵箱</a></p>`
    : '';
  const main = [
    `<h1>${escapeHtml(box.ADMName)}</h1>`,
    `<dl class="facts">${facts}</dl>`,
    `<div class="actions"><a class="btn primary" href="${appBoxUrl(box)}">查看即時空格</a>${directions}</div>`,
    `<p class="muted">即時空格會在地圖中向中華郵政查詢；也可到<a href="https://ezpost.post.gov.tw/ibox/index.html">中華郵政 i郵箱官網</a>查詢。</p>`,
    `<h2>箱格尺寸</h2>`,
    BOX_SIZE_ANSWER,
    sizeTable(),
    nearbyHtml,
  ].join('');
  const placeLd: Record<string, unknown> = {
    '@type': 'Place',
    '@id': `${ORIGIN}${path}#place`,
    name: box.ADMName,
    url: ORIGIN + path,
    ...(location ? { description: `現場位置：${location}` } : {}),
    address: {
      '@type': 'PostalAddress',
      streetAddress: box.address,
      addressLocality: box.city,
      addressRegion: box.country,
      ...(box.zip ? { postalCode: box.zip } : {}),
      addressCountry: 'TW',
    },
    ...(position
      ? {
          geo: { '@type': 'GeoCoordinates', latitude: position[1], longitude: position[0] },
          hasMap: googleDirectionsUrl(position),
        }
      : {}),
  };
  return { path, html: renderDocument({ kind: 'box', path, title, description, crumbs, jsonLd: [placeLd] }, site, main) };
}


/**
 * Every static page and the sitemap, from the box data. Throws when a slug is missing. `gaId` is
 * the Google Analytics measurement ID (scripts/analytics.ts), or null for no analytics.
 */
export function buildSite(input: readonly IBoxBoxLocation[], dataDate: string | null, gaId: string | null = null): Site {
  checkSlugs(input);
  const boxes = [...input].sort((a, b) => collator.compare(a.ADMName, b.ADMName) || a.ADMId.localeCompare(b.ADMId));
  const countyOrder = Object.keys(COUNTY_SLUGS);
  const byCounty = new Map<string, Map<string, IBoxBoxLocation[]>>();
  for (const box of boxes) {
    const districts = byCounty.get(box.country) ?? new Map<string, IBoxBoxLocation[]>();
    byCounty.set(box.country, districts);
    districts.set(box.city, [...(districts.get(box.city) ?? []), box]);
  }
  const counties = [...byCounty.keys()].sort((a, b) => countyOrder.indexOf(a) - countyOrder.indexOf(b));
  const site: SiteContext = {
    counties: counties.map((name) => ({
      name,
      slug: COUNTY_SLUGS[name],
      count: [...byCounty.get(name)!.values()].reduce((sum, list) => sum + list.length, 0),
    })),
    dataDate,
    gaId,
  };
  const pages: Page[] = [];
  for (const county of counties) {
    const areas: Area[] = [...byCounty.get(county)!]
      .map(([district, list]) => ({ county, district, boxes: list }))
      .sort((a, b) => collator.compare(a.district, b.district));
    pages.push(countyPage(county, areas, site));
    for (const area of areas) pages.push(districtPage(area, areas, site));
  }
  const positions = new Map(boxes.map((box) => [box, boxLngLat(box)]));
  for (const box of boxes) {
    const position = positions.get(box) ?? null;
    const others = boxes.filter((other) => other !== box);
    const nearby = position ? nearestFirst(others, position, (other) => positions.get(other) ?? null, NEARBY) : [];
    pages.push(boxPage(box, nearby, position, site));
  }
  const lastmod = pageLastmod(dataDate);
  const privacy = privacyPage(site);
  const sitemap = sitemapXml([
    ...['/', ...pages.map((page) => page.path)].map((path) => ({ path, lastmod })),
    { path: privacy.path, lastmod: PRIVACY_UPDATED },
  ]);
  return { pages: [...pages, privacy], lastmod, sitemap };
}

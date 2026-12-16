/**
 * The static pages' shared shell (scripts/seo/pages.ts): head metadata, header, breadcrumbs and the
 * site footer. Plain HTML with a small inline stylesheet in the brand palette (docs/brand), so a page
 * needs no JavaScript and no second request; the app's own CSS isn't reused because it pins
 * html/body to the viewport (overflow: hidden) for the map.
 */

import { staticAnalyticsScript } from '../analytics';

export const ORIGIN = 'https://ibox.yukai.dev';
export const SITE_NAME = 'ｉ郵箱地圖';

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** JSON for a `<script type="application/ld+json">`: `<` escaped so text can't close the tag. */
export const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

/** The privacy policy (scripts/seo/privacy.ts), linked from every page's footer */
export const PRIVACY_PATH = '/privacy/';

export type PageKind = 'county' | 'district' | 'box' | 'privacy';

export interface Crumb {
  name: string;
  path: string;
}

export interface PageMeta {
  kind: PageKind;
  path: string;
  title: string;
  description: string;
  crumbs: Crumb[];
  /** schema.org nodes besides the BreadcrumbList, which is built from `crumbs` */
  jsonLd: Record<string, unknown>[];
}

/**
 * The one place to add markup to every static page's `<head>` (analytics, verification tags…).
 * Google Analytics when the build has a measurement ID (scripts/analytics.ts), with the page's
 * kind as its content group; never on /privacy/, which loads no analytics.
 */
export function headSnippet(page: Pick<PageMeta, 'kind' | 'path'>, gaId: string | null): string {
  if (page.kind === 'privacy') return '';
  return staticAnalyticsScript(gaId, page.kind);
}

export interface SiteContext {
  /** Counties with boxes, in display order, for the footer */
  counties: { name: string; slug: string; count: number }[];
  /** The data's date (YYYY-MM-DD, Taiwan time), or null when ibox-summary.json is missing */
  dataDate: string | null;
  /** The Google Analytics measurement ID, or null when analytics is off */
  gaId: string | null;
}

// Same rule as src/utils/theme.ts and index.html's inline script: `theme` is an explicit choice,
// else the system theme (the CSS's prefers-color-scheme block covers no-JS visitors).
const THEME_SCRIPT =
  "try{var t=localStorage.getItem('theme');if(t==='dark'||t==='light')document.documentElement.className=t}catch(e){}";

const DARK = '--canvas:#000;--surface:#171717;--line:#262626;--fg:#fafafa;--fg-muted:#a3a3a3;--link:#1bbabc;color-scheme:dark';
const CSS = [
  `:root{--canvas:#fff;--surface:#f5f5f5;--line:#e5e5e5;--fg:#0a0a0a;--fg-muted:#6b6b6b;--link:#0b7f81;color-scheme:light}`,
  `@media(prefers-color-scheme:dark){:root:not(.light){${DARK}}}`,
  `:root.dark{${DARK}}`,
  `*{box-sizing:border-box}`,
  `body{margin:0;font:16px/1.65 system-ui,-apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif;color:var(--fg);background:var(--canvas);-webkit-text-size-adjust:100%}`,
  `.wrap{max-width:48rem;margin:0 auto;padding:0 max(1rem,env(safe-area-inset-right)) 0 max(1rem,env(safe-area-inset-left))}`,
  `a{color:var(--link);text-underline-offset:.15em}`,
  `a:focus-visible,.btn:focus-visible{outline:2px solid var(--link);outline-offset:2px}`,
  `.top{border-bottom:1px solid var(--line);padding-top:env(safe-area-inset-top)}`,
  `.top .wrap{display:flex;align-items:center;justify-content:space-between;gap:.75rem;min-height:3.5rem}`,
  `.brand{display:flex;align-items:center;gap:.5rem;font-weight:700;color:var(--fg);text-decoration:none}`,
  `.crumbs{font-size:.875rem;color:var(--fg-muted);margin:1rem 0 0}`,
  `.crumbs ol{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:.25rem}`,
  `.crumbs li+li::before{content:"›";margin-right:.25rem}`,
  `h1{font-size:1.5rem;line-height:1.3;margin:.5rem 0 .75rem}`,
  `h2{font-size:1.15rem;line-height:1.35;margin:2rem 0 .5rem}`,
  `h3{font-size:1rem;margin:1.25rem 0 .25rem}`,
  `p{margin:.5rem 0}`,
  `.muted{color:var(--fg-muted);font-size:.875rem}`,
  `.actions{display:flex;flex-wrap:wrap;gap:.5rem;margin:1rem 0}`,
  `.btn{display:inline-flex;align-items:center;justify-content:center;min-height:2.75rem;padding:0 1rem;border-radius:.75rem;background:var(--surface);color:var(--fg);font-weight:500;text-decoration:none;flex-grow:1}`,
  `.btn.primary{background:#0b7f81;color:#fff;font-weight:600;flex-grow:999}`,
  `.btn.primary:hover{background:#0b4546}`,
  `.btn:not(.primary):hover{background:var(--line)}`,
  `dl.facts{display:grid;grid-template-columns:max-content 1fr;gap:.25rem 1rem;margin:1rem 0}`,
  `dl.facts dt{color:var(--fg-muted)}dl.facts dd{margin:0}`,
  `.cards{list-style:none;margin:.5rem 0;padding:0;border-top:1px solid var(--line)}`,
  `.cards li{padding:.75rem 0;border-bottom:1px solid var(--line)}`,
  `.cards .name{font-weight:600}.cards p{margin:.125rem 0;font-size:.9375rem}`,
  `.tag{display:inline-block;font-size:.75rem;font-weight:500;padding:0 .375rem;border-radius:.375rem;background:var(--surface);margin-left:.375rem;vertical-align:.1em}`,
  `.areas{list-style:none;margin:.5rem 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(9.5rem,1fr));gap:.5rem}`,
  `.areas a{display:flex;justify-content:space-between;gap:.5rem;padding:.625rem .75rem;border-radius:.75rem;background:var(--surface);color:var(--fg);text-decoration:none}`,
  `.areas a:hover{background:var(--line)}.areas span{color:var(--fg-muted);font-variant-numeric:tabular-nums}`,
  `table{border-collapse:collapse;width:100%;font-size:.9375rem;margin:.5rem 0}`,
  `th,td{text-align:left;padding:.375rem .5rem;border-bottom:1px solid var(--line)}th{font-weight:600}`,
  `td.num{font-variant-numeric:tabular-nums}caption{text-align:left;color:var(--fg-muted);font-size:.875rem}`,
  `footer{margin-top:3rem;padding:1.5rem 0 calc(2rem + env(safe-area-inset-bottom));border-top:1px solid var(--line);font-size:.875rem;color:var(--fg-muted)}`,
  `code{font-size:.9em;overflow-wrap:anywhere}`,
  `.summary{background:var(--surface);border-radius:.75rem;padding:.25rem 1rem .5rem;margin:1rem 0}.summary h2{margin-top:.75rem}`,
  `.policy ul{padding-left:1.25rem}.policy li{margin:.35rem 0}.policy+.policy{border-top:1px solid var(--line);margin-top:3rem;padding-top:1rem}`,
  `footer ul{list-style:none;padding:0;margin:.5rem 0;display:flex;flex-wrap:wrap;gap:.25rem 1rem}`,
].join('');

const LOGO = '<img src="/favicon.svg" width="28" height="28" alt="">';

function breadcrumbLd(crumbs: Crumb[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: ORIGIN + crumb.path,
    })),
  };
}

function footer(site: SiteContext): string {
  const counties = site.counties
    .map((county) => `<li><a href="/${county.slug}/">${escapeHtml(county.name)}</a></li>`)
    .join('');
  const date = site.dataDate ? `據點資料更新：<time datetime="${site.dataDate}">${site.dataDate}</time>。` : '';
  return `<footer><div class="wrap"><nav aria-label="各縣市 i郵箱"><strong>各縣市 i郵箱</strong><ul>${counties}</ul></nav><p>${date}資料來源：<a href="https://ezpost.post.gov.tw/ibox/index.html">中華郵政 i郵箱位置查詢</a>。本站為非官方社群地圖，箱格與現場狀況請以現場及中華郵政公告為準。</p><ul><li><a href="/">互動 i郵箱地圖</a></li><li><a href="/llms.txt">AI 網站指南（llms.txt）</a></li><li><a href="${PRIVACY_PATH}">隱私權政策</a></li><li><a href="https://github.com/Yukaii/ibox-easymap">GitHub</a></li></ul></div></footer>`;
}

export function renderDocument(page: PageMeta, site: SiteContext, mainHtml: string): string {
  const url = ORIGIN + page.path;
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const jsonLd = { '@context': 'https://schema.org', '@graph': [breadcrumbLd(page.crumbs), ...page.jsonLd] };
  const head = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',
    `<title>${title}</title>`,
    `<meta name="description" content="${description}">`,
    `<link rel="canonical" href="${url}">`,
    '<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">',
    '<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">',
    '<link rel="icon" type="image/svg+xml" href="/favicon.svg">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png">',
    '<link rel="alternate" type="text/plain" href="/llms.txt" title="AI 網站指南">',
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    '<meta property="og:locale" content="zh_TW">',
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:image" content="${ORIGIN}/og-image.png">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
    `<script>${THEME_SCRIPT}</script>`,
    `<style>${CSS}</style>`,
    `<script type="application/ld+json">${safeJson(jsonLd)}</script>`,
    headSnippet(page, site.gaId),
  ].join('');
  const crumbs = page.crumbs
    .map((crumb, index) =>
      index === page.crumbs.length - 1
        ? `<li><a href="${crumb.path}" aria-current="page">${escapeHtml(crumb.name)}</a></li>`
        : `<li><a href="${crumb.path}">${escapeHtml(crumb.name)}</a></li>`,
    )
    .join('');
  const header = `<header class="top"><div class="wrap"><a class="brand" href="/">${LOGO}${SITE_NAME}</a><a href="/">開啟地圖</a></div></header>`;
  return `<!doctype html><html lang="zh-TW"><head>${head}</head><body>${header}<div class="wrap"><nav class="crumbs" aria-label="麵包屑"><ol>${crumbs}</ol></nav><main>${mainHtml}</main></div>${footer(site)}</body></html>`;
}

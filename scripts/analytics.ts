/**
 * The Google Analytics 4 tag, written into the app's index.html (vite.config.ts) and every static
 * page's <head> (scripts/seo/template.ts `headSnippet`), from one place so both send the same
 * settings. Nothing is written unless the build has `VITE_GA_MEASUREMENT_ID`: local builds, CI and
 * forks load no Google code at all.
 *
 * What the tag may see is described on /privacy/ (scripts/seo/privacy.ts); change both together.
 */

export const GA_SCRIPT_ORIGIN = 'https://www.googletagmanager.com';
const MEASUREMENT_ID = /^G-[A-Z0-9]{4,20}$/;

/** The measurement ID to use, or null when analytics is off. A malformed one fails the build. */
export function measurementId(raw: string | undefined = process.env.VITE_GA_MEASUREMENT_ID): string | null {
  const id = raw?.trim();
  if (!id) return null;
  if (!MEASUREMENT_ID.test(id)) throw new Error(`VITE_GA_MEASUREMENT_ID must look like G-XXXXXXXXXX, got ${JSON.stringify(id)}`);
  return id;
}

/**
 * `config` settings for every page: no Google signals (cross-device identification) and no ad
 * personalisation. GA4 doesn't log or store IP addresses, so there's no `anonymize_ip` to set.
 * `content_group` says which kind of page it was: the app, or a static county/district/box page.
 */
export function gaConfig(contentGroup: string) {
  return { allow_google_signals: false, allow_ad_personalization_signals: false, content_group: contentGroup };
}

const json = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

const STUB = (id: string, contentGroup: string) =>
  `window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config',${json(id)},${json(gaConfig(contentGroup))});`;

const loaderSrc = (id: string) => `${GA_SCRIPT_ORIGIN}/gtag/js?id=${encodeURIComponent(id)}`;

/**
 * For the app. Runs after index.html's first script (#incoming-link) has taken `?box=` and
 * `?lang=` out of the address, and does nothing if that script failed (`__incomingLink` unset),
 * so Google never sees a URL holding a box. gtag.js itself is fetched only once the page has
 * loaded and the browser is idle: it must not compete with the first paint, the box data or the
 * map. Events the app sends before then wait in `dataLayer`.
 */
export function appAnalyticsScript(id: string | null): string {
  if (!id) return '';
  const load = `var s=document.createElement('script');s.async=true;s.src=${json(loaderSrc(id))};document.head.appendChild(s);`;
  return `<script id="analytics">(function(){if(!window.__incomingLink)return;${STUB(id, 'app')}function load(){${load}}addEventListener('load',function(){if('requestIdleCallback' in window)requestIdleCallback(load,{timeout:2000});else setTimeout(load,500)},{once:true})})()</script>`;
}

/**
 * For a static page. Those carry no visitor state in their URL, so the tag loads right away
 * (async). Directions links (`data-directions`, URLs holding the box's coordinates and name) are
 * kept from gtag.js's outbound-click listener and counted as the app's own `directions` event.
 */
export function staticAnalyticsScript(id: string | null, contentGroup: string): string {
  if (!id) return '';
  const untracked =
    "var r=document.documentElement;function d(e){return e.target&&e.target.closest?e.target.closest('a[data-directions]'):null}" +
    "r.addEventListener('click',function(e){var a=d(e);if(a){e.stopPropagation();gtag('event','directions',{provider:a.getAttribute('data-directions')})}});" +
    "r.addEventListener('auxclick',function(e){if(d(e))e.stopPropagation()});";
  return `<script async src="${loaderSrc(id)}"></script><script>${STUB(id, contentGroup)}${untracked}</script>`;
}

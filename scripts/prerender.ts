/**
 * Writes the static county, district and box pages and dist/sitemap.xml after `vite build`, from
 * the same dumped data the app ships (public/ibox-boxes.json, public/ibox-summary.json). See
 * scripts/seo/pages.ts for what each page holds and AGENTS.md ("SEO") for the rules.
 *
 *   bun scripts/prerender.ts
 */
import type { IBoxBoxLocation } from '../src/types';
import { expandBox, type StoredBox } from '../src/utils/box';
import { formatDataDate } from '../src/utils/dataDate';
import { measurementId } from './analytics';
import { buildSite } from './seo/pages';

export async function prerender(dist = 'dist', data = 'public'): Promise<void> {
  const started = performance.now();
  if (!(await Bun.file(`${dist}/index.html`).exists())) throw new Error('Run vite build before prerendering.');
  const source = Bun.file(`${data}/ibox-boxes.json`);
  if (!(await source.exists())) throw new Error(`Missing ${source.name}. Run bun run dump-data first.`);
  const boxes: IBoxBoxLocation[] = ((await source.json()) as StoredBox[]).map(expandBox);
  if (boxes.length === 0) throw new Error(`No boxes in ${source.name}`);
  const summary = Bun.file(`${data}/ibox-summary.json`);
  const dataDate = (await summary.exists()) ? formatDataDate(((await summary.json()) as { lastUpdated?: unknown }).lastUpdated) : null;
  if (!dataDate) console.warn('prerender: no data date (ibox-summary.json missing); <lastmod> falls back to PAGES_UPDATED');

  const gaId = measurementId();
  const site = buildSite(boxes, dataDate, gaId);
  let bytes = 0;
  for (const page of site.pages) bytes += await Bun.write(`${dist}${page.path}index.html`, page.html);
  await Bun.write(`${dist}/sitemap.xml`, site.sitemap);
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  console.log(
    `prerender: ${site.pages.length} pages (${(bytes / 1024 / 1024).toFixed(1)} MiB HTML), sitemap of ${site.pages.length + 1} URLs, lastmod ${site.lastmod}, analytics ${gaId ? 'on' : 'off'}, in ${seconds} s`,
  );
}

if (import.meta.main) await prerender();

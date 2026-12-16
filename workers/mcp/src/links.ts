import { COUNTY_SLUGS, DISTRICT_SLUGS } from '../../../scripts/seo/slugs';

export const SITE = 'https://ibox.yukai.dev';

/** A link to our own site, tagged `utm_source=mcp` so visits from an assistant's answer can be told apart. */
function siteLink(path: string, params: Record<string, string> = {}): string {
  const url = new URL(path, SITE);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set('utm_source', 'mcp');
  return url.toString();
}

/**
 * The two links every box result carries: `url`, the box's static page (address, on-site location,
 * directions, nearby boxes; no JavaScript needed), and `appUrl`, which opens the map on the box with
 * its live availability. Same paths as scripts/seo/pages.ts's `boxPath` and `appBoxUrl`.
 */
export function boxLinks(id: string): { url: string; appUrl: string } {
  return { url: siteLink(`/box/${encodeURIComponent(id)}/`), appUrl: siteLink('/', { box: id }) };
}

/** The static county or district page, or undefined for a name without a slug (scripts/seo/slugs.ts). */
export function areaUrl(county: string, district?: string): string | undefined {
  const countySlug = COUNTY_SLUGS[county];
  if (!countySlug) return undefined;
  if (district === undefined) return siteLink(`/${countySlug}/`);
  const districtSlug = DISTRICT_SLUGS[county]?.[district];
  return districtSlug ? siteLink(`/${countySlug}/${districtSlug}/`) : undefined;
}

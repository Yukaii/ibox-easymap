import type { LngLat } from './geo';

const coords = ([lng, lat]: LngLat) => `${lat},${lng}`;

/**
 * Google Maps' universal directions link: opens the Google Maps app on Android and iOS when it's
 * installed, the website otherwise. No travel mode, so the app keeps the visitor's usual one.
 */
export function googleDirectionsUrl(destination: LngLat): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${coords(destination)}`;
}

/** Apple Maps directions; iOS and macOS route maps.apple.com links to the Maps app. */
export function appleDirectionsUrl(destination: LngLat, name?: string): string {
  const params = new URLSearchParams({ daddr: coords(destination) });
  if (name) params.set('q', name);
  return `https://maps.apple.com/?${params}`;
}

/** iPhone, iPad (which presents as a Mac) or Mac: where Apple Maps is installed. */
export function isApplePlatform(userAgent: string): boolean {
  return /iPhone|iPad|iPod|Macintosh/.test(userAgent) && !/Android/.test(userAgent);
}

export const BOX_PARAM = 'box';

/** A link that opens the app on this box: the only state that ever goes into a URL. */
export function boxShareUrl(appUrl: string, admId: string): string {
  const url = new URL(appUrl);
  url.search = '';
  url.hash = '';
  url.searchParams.set(BOX_PARAM, admId);
  return url.toString();
}

/** Reads `?box=` from an incoming link; returns the id and the URL without it. */
export function takeBoxParam(href: string): { boxId: string | null; cleanUrl: string } {
  const url = new URL(href);
  const boxId = url.searchParams.get(BOX_PARAM)?.trim() || null;
  url.searchParams.delete(BOX_PARAM);
  return { boxId, cleanUrl: url.toString() };
}

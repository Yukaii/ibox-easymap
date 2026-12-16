import type { IBoxBoxLocation } from '../types';

export type LngLat = [lng: number, lat: number];
export type Bounds = [southWest: LngLat, northEast: LngLat];

/** A box's coordinates, or null when the crawled strings aren't a valid position. */
export function boxLngLat(box: Pick<IBoxBoxLocation, 'Longitude' | 'Latitude'>): LngLat | null {
  const lng = Number.parseFloat(box.Longitude);
  const lat = Number.parseFloat(box.Latitude);
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return [lng, lat];
}

/** The smallest box enclosing every point, or null for no points. */
export function boundsOf(points: readonly LngLat[]): Bounds | null {
  if (points.length === 0) return null;
  let [minLng, minLat] = points[0];
  let [maxLng, maxLat] = points[0];
  for (const [lng, lat] of points) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

const EARTH_RADIUS_M = 6_371_008.8;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in metres (haversine); well under 0.5% off at city scale. */
export function distanceMeters([lng1, lat1]: LngLat, [lng2, lat2]: LngLat): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The items closest to `origin` first, each with its distance; items without a position are dropped. */
export function nearestFirst<T>(
  items: readonly T[],
  origin: LngLat,
  positionOf: (item: T) => LngLat | null,
  limit = Number.POSITIVE_INFINITY,
): { item: T; meters: number }[] {
  const ranked: { item: T; meters: number }[] = [];
  for (const item of items) {
    const position = positionOf(item);
    if (position) ranked.push({ item, meters: distanceMeters(origin, position) });
  }
  ranked.sort((a, b) => a.meters - b.meters);
  return Number.isFinite(limit) ? ranked.slice(0, limit) : ranked;
}

/** Metres rounded to 10 (at least 10) under 1 km; km with one decimal under 10 km, whole above. */
export function roundDistance(meters: number): { value: string; unit: 'm' | 'km' } {
  if (meters < 1000) return { value: String(Math.max(10, Math.round(meters / 10) * 10)), unit: 'm' };
  const km = meters / 1000;
  return { value: km < 10 ? km.toFixed(1) : String(Math.round(km)), unit: 'km' };
}

export function contains([[west, south], [east, north]]: Bounds, [lng, lat]: LngLat): boolean {
  return lng >= west && lng <= east && lat >= south && lat <= north;
}

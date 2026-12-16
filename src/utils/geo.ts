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

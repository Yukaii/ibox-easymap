import type { Feature, Polygon } from 'geojson';
import type { LngLat } from './geo';

/** Whole of Taiwan, including Kinmen and Matsu at the left edge */
export const TAIWAN_VIEW: { center: LngLat; zoom: number } = { center: [120.9, 23.7], zoom: 6.4 };

/** CARTO basemaps. A label-language step (i18n PR) slots in here. */
export function mapStyleUrl(dark: boolean): string {
  return dark
    ? 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
    : 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';
}

const METERS_PER_DEGREE_LAT = 111_320;

/** A circle of `radius` metres around a point, as a polygon (for the location accuracy ring). */
export function circlePolygon([lng, lat]: LngLat, radius: number, steps = 48): Feature<Polygon> {
  const dLat = radius / METERS_PER_DEGREE_LAT;
  const dLng = radius / (METERS_PER_DEGREE_LAT * Math.cos((lat * Math.PI) / 180));
  const ring: LngLat[] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * 2 * Math.PI;
    ring.push([lng + dLng * Math.cos(angle), lat + dLat * Math.sin(angle)]);
  }
  return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: {} };
}

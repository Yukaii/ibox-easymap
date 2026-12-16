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

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface CameraPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** The side panel: 380px wide, 12px from the left edge (after the left inset) */
export const PANEL_WIDTH = 380;
const PANEL_GAP = 12;
/** The phone's top bar: brand and menu, 44px tall, 8px under the top inset, plus a margin */
const TOP_BAR = 64;

/**
 * Padding for camera moves, so a focused box centres in the part of the map nothing covers: right
 * of the panel (≥ 768px) or between the top bar and the sheet (`covered`, its height at the target
 * snap). The safe-area insets count too: in landscape a phone's notch side is `left` or `right`,
 * and the panel sits after the left one.
 */
export function cameraPadding({ desktop, covered, insets }: { desktop: boolean; covered: number; insets: Insets }): CameraPadding {
  if (desktop) {
    return { top: insets.top, bottom: insets.bottom, left: insets.left + PANEL_GAP + PANEL_WIDTH + PANEL_GAP, right: insets.right };
  }
  return { top: insets.top + TOP_BAR, bottom: covered, left: insets.left, right: insets.right };
}

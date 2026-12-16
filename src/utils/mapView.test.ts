import { expect, test } from 'bun:test';
import { distanceMeters, type LngLat } from './geo';
import { circlePolygon, mapStyleUrl } from './mapView';

test('circlePolygon is a closed ring at the given radius', () => {
  const center: LngLat = [121.5, 25];
  const ring = circlePolygon(center, 100, 16).geometry.coordinates[0] as LngLat[];
  expect(ring).toHaveLength(17);
  expect(ring[0]).toEqual(ring[16]);
  for (const point of ring) expect(distanceMeters(center, point)).toBeCloseTo(100, -1);
});

test('mapStyleUrl follows the theme', () => {
  expect(mapStyleUrl(true)).toContain('dark-matter');
  expect(mapStyleUrl(false)).toContain('positron');
});

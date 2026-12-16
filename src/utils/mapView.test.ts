import { expect, test } from 'bun:test';
import { distanceMeters, type LngLat } from './geo';
import { cameraPadding, circlePolygon, mapStyleUrl } from './mapView';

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

const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };

test('cameraPadding keeps the panel side clear on desktop', () => {
  expect(cameraPadding({ desktop: true, covered: 0, insets: NO_INSETS })).toEqual({ top: 0, bottom: 0, left: 404, right: 0 });
});

test('cameraPadding adds the landscape insets beside the panel', () => {
  // iPhone in landscape, notch on the left: the panel starts after the inset
  const padding = cameraPadding({ desktop: true, covered: 0, insets: { top: 0, right: 47, bottom: 21, left: 47 } });
  expect(padding).toEqual({ top: 0, bottom: 21, left: 451, right: 47 });
});

test('cameraPadding on a phone: top bar under the notch, sheet below', () => {
  expect(cameraPadding({ desktop: false, covered: 300, insets: NO_INSETS })).toEqual({ top: 64, bottom: 300, left: 0, right: 0 });
  expect(cameraPadding({ desktop: false, covered: 300, insets: { top: 47, right: 0, bottom: 34, left: 0 } })).toEqual({
    top: 111,
    bottom: 300,
    left: 0,
    right: 0,
  });
});

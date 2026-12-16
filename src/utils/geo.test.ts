import { describe, expect, test } from 'bun:test';
import { boundsOf, boxLngLat } from './geo';

describe('boxLngLat', () => {
  test('parses the crawled coordinate strings', () => {
    expect(boxLngLat({ Longitude: '121.5170', Latitude: '25.0478' })).toEqual([121.517, 25.0478]);
  });

  test('rejects missing or out-of-range coordinates', () => {
    expect(boxLngLat({ Longitude: '', Latitude: '25' })).toBeNull();
    expect(boxLngLat({ Longitude: 'abc', Latitude: '25' })).toBeNull();
    expect(boxLngLat({ Longitude: '121', Latitude: '95' })).toBeNull();
    expect(boxLngLat({ Longitude: '200', Latitude: '25' })).toBeNull();
  });
});

describe('boundsOf', () => {
  test('is null for no points', () => {
    expect(boundsOf([])).toBeNull();
  });

  test('collapses to the point for a single point', () => {
    expect(boundsOf([[121, 25]])).toEqual([
      [121, 25],
      [121, 25],
    ]);
  });

  test('encloses all points', () => {
    expect(
      boundsOf([
        [121.5, 25.0],
        [120.2, 22.6],
        [121.6, 24.0],
      ]),
    ).toEqual([
      [120.2, 22.6],
      [121.6, 25.0],
    ]);
  });
});

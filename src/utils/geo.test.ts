import { describe, expect, test } from 'bun:test';
import { boundsOf, boxLngLat, contains, distanceMeters, type LngLat, nearestFirst, roundDistance } from './geo';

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

const TAIPEI_101: LngLat = [121.5654, 25.0339];
const TAIPEI_MAIN: LngLat = [121.517, 25.0478];
const KAOHSIUNG_MAIN: LngLat = [120.3025, 22.6394];

describe('distanceMeters', () => {
  test('is zero for the same point', () => {
    expect(distanceMeters(TAIPEI_101, TAIPEI_101)).toBe(0);
  });

  test('matches known distances', () => {
    // Taipei 101 to Taipei Main Station: about 5.1 km
    expect(distanceMeters(TAIPEI_101, TAIPEI_MAIN)).toBeGreaterThan(5000);
    expect(distanceMeters(TAIPEI_101, TAIPEI_MAIN)).toBeLessThan(5200);
    // Taipei Main to Kaohsiung Main: about 295 km as the crow flies (267.8 km north, 123.6 km east)
    expect(Math.round(distanceMeters(TAIPEI_MAIN, KAOHSIUNG_MAIN) / 1000)).toBe(295);
  });

  test('one degree of latitude is about 111.2 km', () => {
    expect(distanceMeters([121, 23], [121, 24]) / 1000).toBeCloseTo(111.2, 0);
  });

  test('is symmetric', () => {
    expect(distanceMeters(TAIPEI_MAIN, KAOHSIUNG_MAIN)).toBeCloseTo(distanceMeters(KAOHSIUNG_MAIN, TAIPEI_MAIN), 6);
  });
});

describe('nearestFirst', () => {
  const places: { name: string; at: LngLat | null }[] = [
    { name: 'kaohsiung', at: KAOHSIUNG_MAIN },
    { name: 'nowhere', at: null },
    { name: 'main', at: TAIPEI_MAIN },
    { name: '101', at: TAIPEI_101 },
  ];

  test('sorts by distance and drops items without a position', () => {
    const ranked = nearestFirst(places, TAIPEI_101, (p) => p.at);
    expect(ranked.map((r) => r.item.name)).toEqual(['101', 'main', 'kaohsiung']);
    expect(ranked[0].meters).toBe(0);
  });

  test('respects the limit', () => {
    expect(nearestFirst(places, TAIPEI_101, (p) => p.at, 2).map((r) => r.item.name)).toEqual(['101', 'main']);
  });
});

describe('roundDistance', () => {
  test('metres round to 10, with a floor of 10', () => {
    expect(roundDistance(3)).toEqual({ value: '10', unit: 'm' });
    expect(roundDistance(354)).toEqual({ value: '350', unit: 'm' });
  });

  test('kilometres get one decimal under 10 km', () => {
    expect(roundDistance(1234)).toEqual({ value: '1.2', unit: 'km' });
    expect(roundDistance(23_456)).toEqual({ value: '23', unit: 'km' });
  });
});

test('contains is inclusive of the edges', () => {
  const bounds = boundsOf([TAIPEI_101, KAOHSIUNG_MAIN])!;
  expect(contains(bounds, [121, 24])).toBe(true);
  expect(contains(bounds, TAIPEI_101)).toBe(true);
  expect(contains(bounds, [119, 24])).toBe(false);
});

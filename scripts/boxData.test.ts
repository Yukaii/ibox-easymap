import { describe, expect, test } from 'bun:test';
import { fixSwappedCoordinates, isInTaiwan, validateBoxes } from './boxData';

const box = (Longitude: string, Latitude: string, ADMId = '1') => ({ ADMId, ADMName: `box ${ADMId}`, Longitude, Latitude });

describe('isInTaiwan', () => {
  test('includes Taiwan and its outlying islands', () => {
    expect(isInTaiwan(121.517, 25.048)).toBe(true); // Taipei
    expect(isInTaiwan(118.317, 24.432)).toBe(true); // Kinmen
    expect(isInTaiwan(119.95, 26.16)).toBe(true); // Matsu
    expect(isInTaiwan(121.55, 22.05)).toBe(true); // Orchid Island
  });

  test('excludes swapped and nonsense coordinates', () => {
    expect(isInTaiwan(24.136, 120.65)).toBe(false);
    expect(isInTaiwan(0, 0)).toBe(false);
    expect(isInTaiwan(Number.NaN, 25)).toBe(false);
  });
});

describe('fixSwappedCoordinates', () => {
  test('swaps latitude and longitude back when that lands in Taiwan', () => {
    const { box: fixed, swapped } = fixSwappedCoordinates(box('24.136095', '120.65065'));
    expect(swapped).toBe(true);
    expect(fixed).toMatchObject({ Longitude: '120.65065', Latitude: '24.136095' });
  });

  test('keeps the other fields', () => {
    expect(fixSwappedCoordinates(box('25.1', '121.7', '42')).box).toMatchObject({ ADMId: '42', ADMName: 'box 42' });
  });

  test('leaves correct coordinates alone', () => {
    const original = box('121.517', '25.048');
    expect(fixSwappedCoordinates(original)).toEqual({ box: original, swapped: false });
  });

  test('leaves coordinates alone when swapping would not help', () => {
    const original = box('0', '0');
    expect(fixSwappedCoordinates(original)).toEqual({ box: original, swapped: false });
  });
});

describe('validateBoxes', () => {
  const good = [box('121.5', '25.0', '1'), box('120.3', '22.6', '2'), box('118.3', '24.4', '3'), box('121.6', '24.0', '4'), box('120.6', '24.1', '5')];

  test('passes good data', () => {
    expect(validateBoxes(good, 5)).toEqual([]);
    expect(validateBoxes(good, null)).toEqual([]);
  });

  test('fails on no data', () => {
    expect(validateBoxes([], null)).toHaveLength(1);
  });

  test('allows up to a 20% drop and fails beyond it', () => {
    expect(validateBoxes(good.slice(0, 4), 5)).toEqual([]);
    expect(validateBoxes(good.slice(0, 3), 5)[0]).toContain('dropped from 5 to 3');
  });

  test('reports every box outside Taiwan', () => {
    const errors = validateBoxes([...good, box('24.1', '120.6', '9'), box('', '', '10')], 5);
    expect(errors).toHaveLength(2);
    expect(errors[0]).toContain('9 box 9');
  });
});

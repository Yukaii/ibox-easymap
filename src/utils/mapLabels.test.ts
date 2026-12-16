import { expect, test } from 'bun:test';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { SUPPORTED_LOCALES } from '../i18n/locales';
import { isNameLabel, labelExpression, localizeMapLabels } from './mapLabels';

test('every locale falls back to the local name last', () => {
  for (const locale of SUPPORTED_LOCALES) {
    const expression = labelExpression(locale);
    expect(expression[0]).toBe('coalesce');
    expect(expression.at(-1)).toEqual(['get', 'name']);
  }
  expect(labelExpression('ko')).toEqual(['coalesce', ['get', 'name:ko'], ['get', 'name:en'], ['get', 'name']]);
  expect(labelExpression('ja')).toEqual(['coalesce', ['get', 'name:ja'], ['get', 'name']]);
});

test('name labels are told apart from house numbers and cluster counts', () => {
  expect(isNameLabel(['coalesce', ['get', 'name_en'], ['get', 'name']])).toBe(true);
  expect(isNameLabel('{name}')).toBe(true);
  expect(isNameLabel('{housenumber}')).toBe(false);
  expect(isNameLabel(['get', 'point_count_abbreviated'])).toBe(false);
  expect(isNameLabel(undefined)).toBe(false);
});

test('localizeMapLabels rewrites name labels once and leaves other layers alone', () => {
  const layers = [
    { id: 'place', type: 'symbol', layout: { 'text-field': ['get', 'name'] } },
    { id: 'housenumber', type: 'symbol', layout: { 'text-field': '{housenumber}' } },
    { id: 'cluster-count', type: 'symbol', layout: { 'text-field': ['get', 'point_count_abbreviated'] } },
    { id: 'water', type: 'fill' },
  ];
  const calls: string[] = [];
  const map = {
    getStyle: () => ({ layers }),
    setLayoutProperty: (id: string, _name: string, value: unknown) => {
      calls.push(id);
      const layer = layers.find((candidate) => candidate.id === id)!;
      layer.layout = { 'text-field': value as never };
    },
  } as unknown as MapLibreMap;
  localizeMapLabels(map, 'en');
  expect(calls).toEqual(['place']);
  localizeMapLabels(map, 'en'); // idempotent: no styledata feedback loop
  expect(calls).toEqual(['place']);
  localizeMapLabels(map, 'ja');
  expect(calls).toEqual(['place', 'place']);
});

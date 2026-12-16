import { expect, test } from 'bun:test';
import { keepTogether } from './text';

test('the brand becomes its own unbreakable run', () => {
  expect(keepTogether('Taipei Xinyi Post Office i-Box')).toEqual([
    { text: 'Taipei Xinyi Post Office ', nowrap: false },
    { text: 'i-Box', nowrap: true },
  ]);
  expect(keepTogether('i-Box at i-Box')).toEqual([
    { text: 'i-Box', nowrap: true },
    { text: ' at ', nowrap: false },
    { text: 'i-Box', nowrap: true },
  ]);
});

test('text without it is one run, unchanged', () => {
  expect(keepTogether('臺北信義郵局ｉ郵箱')).toEqual([{ text: '臺北信義郵局ｉ郵箱', nowrap: false }]);
  expect(keepTogether('')).toEqual([{ text: '', nowrap: false }]);
});

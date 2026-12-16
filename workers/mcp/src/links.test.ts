import { expect, test } from 'bun:test';
import { areaUrl, boxLinks } from './links';

test('boxLinks: the static page and the app link, both tagged utm_source=mcp', () => {
  expect(boxLinks('1000')).toEqual({
    url: 'https://ibox.yukai.dev/box/1000/?utm_source=mcp',
    appUrl: 'https://ibox.yukai.dev/?box=1000&utm_source=mcp',
  });
});

test('boxLinks escapes the id', () => {
  const { url, appUrl } = boxLinks('a/b&c');
  expect(new URL(url).pathname).toBe('/box/a%2Fb%26c/');
  expect(new URL(appUrl).searchParams.get('box')).toBe('a/b&c');
});

test('areaUrl follows the checked-in slugs', () => {
  expect(areaUrl('臺北市')).toBe('https://ibox.yukai.dev/taipei/?utm_source=mcp');
  expect(areaUrl('臺北市', '大安區')).toBe('https://ibox.yukai.dev/taipei/da-an/?utm_source=mcp');
  expect(areaUrl('火星市')).toBeUndefined();
  expect(areaUrl('臺北市', '火星區')).toBeUndefined();
});

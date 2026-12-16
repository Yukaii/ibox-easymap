import { beforeEach, expect, test } from 'bun:test';
import { fakeFetch, memoryCache, STORED, TRANSLATIONS } from '../test/helpers';
import { DATA_TTL_SECONDS, type DataLoader, loadDataset, resetDataset } from './data';

beforeEach(resetDataset);

const site = { '/ibox-boxes.json': STORED, '/i18n/boxes.en.json': TRANSLATIONS, '/ibox-summary.json': { lastUpdated: '2026-12-16T06:49:23.609Z' } };

function loader(overrides: Partial<DataLoader> = {}): DataLoader & { pending: Promise<unknown>[] } {
  const pending: Promise<unknown>[] = [];
  return { fetch: fakeFetch({ site }).fetch, cache: memoryCache(), origin: 'https://ibox.yukai.dev', now: () => 0, waitUntil: (p) => pending.push(p), pending, ...overrides };
}

test('loads the published files and expands the compact boxes', async () => {
  const data = await loadDataset(loader());
  expect(data.boxes).toHaveLength(STORED.length);
  expect(data.byId.get('1000')?.AllAddress).toBe('臺北市南港區昆陽街23號');
  expect(data.translations?.counties['臺北市']).toBe('Taipei City');
  expect(data.updated).toBe('2026-12-16T06:49:23.609Z');
});

test('keeps the parsed data an hour in the isolate, then reloads', async () => {
  let now = 0;
  const fake = fakeFetch({ site });
  const l = loader({ fetch: fake.fetch, cache: null, now: () => now });
  await loadDataset(l);
  await loadDataset(l);
  expect(fake.siteCalls).toHaveLength(3);
  now = DATA_TTL_SECONDS * 1000;
  await loadDataset(l);
  expect(fake.siteCalls).toHaveLength(6);
});

test('a new isolate reads the files from the Cache API', async () => {
  const cache = memoryCache();
  const first = loader({ cache });
  await loadDataset(first);
  await Promise.all(first.pending);
  expect(cache.store.size).toBe(3);
  resetDataset();
  const fake = fakeFetch({ site });
  await loadDataset(loader({ cache, fetch: fake.fetch }));
  expect(fake.siteCalls).toHaveLength(0);
});

test('missing translations and summary are fine; a missing box list fails and is retried', async () => {
  const partial = await loadDataset(loader({ fetch: fakeFetch({ site: { '/ibox-boxes.json': STORED } }).fetch }));
  expect(partial.translations).toBeNull();
  expect(partial.updated).toBeNull();

  resetDataset();
  const broken = loader({ fetch: fakeFetch({ site: {} }).fetch, cache: null });
  await expect(loadDataset(broken)).rejects.toThrow('/ibox-boxes.json: HTTP 404');
  const fixed = await loadDataset({ ...broken, fetch: fakeFetch({ site }).fetch });
  expect(fixed.boxes.length).toBe(STORED.length);
});

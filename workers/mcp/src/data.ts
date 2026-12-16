import type { BoxTranslations } from '../../../src/i18n/boxTranslations';
import type { IBoxBoxLocation } from '../../../src/types';
import { expandBox, type StoredBox } from '../../../src/utils/box';

/**
 * The box list, as the published site serves it (the same files the app loads): the compact
 * `/ibox-boxes.json`, the English in `/i18n/boxes.en.json` and the data date in `/ibox-summary.json`.
 * The data changes monthly, so each file is kept an hour in the Cache API (shared by the isolates
 * of a Cloudflare location) and the parsed result an hour in this isolate.
 */
export interface Dataset {
  boxes: IBoxBoxLocation[];
  byId: Map<string, IBoxBoxLocation>;
  /** English names and addresses, or null when the file couldn't be loaded (results stay Chinese). */
  translations: BoxTranslations | null;
  /** When the locations were last crawled (ISO 8601), or null. */
  updated: string | null;
}

/** `fetch` as the Worker uses it (Bun's type adds extras a mock needn't have). */
export type Fetch = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export interface DataLoader {
  fetch: Fetch;
  /** The Cache API (`caches.default`), or null where there is none. */
  cache: Cache | null;
  /** Where the site is served, e.g. https://ibox.yukai.dev */
  origin: string;
  now: () => number;
  waitUntil: (promise: Promise<unknown>) => void;
}

export const DATA_TTL_SECONDS = 3600;

export function datasetFrom(stored: readonly StoredBox[], translations: BoxTranslations | null, updated: string | null): Dataset {
  const boxes = stored.map(expandBox);
  return { boxes, byId: new Map(boxes.map((box) => [box.ADMId, box])), translations, updated };
}

let memo: { origin: string; at: number; promise: Promise<Dataset> } | null = null;

/** The dataset, from this isolate's memory when under an hour old; a failed load is retried next time. */
export function loadDataset(loader: DataLoader): Promise<Dataset> {
  const now = loader.now();
  if (memo && memo.origin === loader.origin && now - memo.at < DATA_TTL_SECONDS * 1000) return memo.promise;
  const promise = fetchDataset(loader);
  const entry = { origin: loader.origin, at: now, promise };
  memo = entry;
  promise.catch(() => {
    if (memo === entry) memo = null;
  });
  return promise;
}

/** Forget the isolate's copy (tests). */
export function resetDataset(): void {
  memo = null;
}

async function fetchDataset(loader: DataLoader): Promise<Dataset> {
  const [boxes, translations, summary] = await Promise.all([
    cachedJson('/ibox-boxes.json', loader, true),
    cachedJson('/i18n/boxes.en.json', loader, false).catch(() => null),
    cachedJson('/ibox-summary.json', loader, false).catch(() => null),
  ]);
  if (!Array.isArray(boxes) || boxes.length === 0) throw new Error('the box list is empty or malformed');
  const updated = (summary as { lastUpdated?: unknown } | null)?.lastUpdated;
  return datasetFrom(
    boxes as StoredBox[],
    isTranslations(translations) ? translations : null,
    typeof updated === 'string' ? updated : null,
  );
}

function isTranslations(value: unknown): value is BoxTranslations {
  const t = value as BoxTranslations | null;
  return typeof t?.counties === 'object' && typeof t?.districts === 'object' && typeof t?.boxes === 'object';
}

async function cachedJson(path: string, loader: DataLoader, required: boolean): Promise<unknown> {
  const url = new URL(path, loader.origin).toString();
  const hit = await loader.cache?.match(url);
  if (hit) return hit.json();
  const response = await loader.fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    if (required) throw new Error(`${path}: HTTP ${response.status}`);
    return null;
  }
  const text = await response.text();
  const value: unknown = JSON.parse(text);
  if (loader.cache) {
    const stored = new Response(text, {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${DATA_TTL_SECONDS}` },
    });
    loader.waitUntil(loader.cache.put(url, stored).catch(() => undefined));
  }
  return value;
}

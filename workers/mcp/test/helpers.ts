import type { BoxTranslations } from '../../../src/i18n/boxTranslations';
import type { BoxSize } from '../../../src/types';
import type { StoredBox } from '../../../src/utils/box';
import { type Dataset, datasetFrom, type Fetch } from '../src/data';
import { type RateLimiter, Semaphore } from '../src/limits';
import { type LiveDeps, UPSTREAM_URL } from '../src/live';
import boxes from './fixtures/boxes.json';
import translations from './fixtures/boxes.en.json';

/** 24 real boxes (Taipei 南港/信義/大安, 板橋, 中和, 新竹市東區, 基隆市信義區, 臺中市北區/東區, 高雄) and their English. */
export const STORED = boxes as StoredBox[];
export const TRANSLATIONS = translations as unknown as BoxTranslations;
export const fixtureData = (): Dataset => datasetFrom(STORED, TRANSLATIONS, '2026-12-16T06:49:23.609Z');

/** An in-memory stand-in for the Cache API (match/put by URL; expiry is the code's own check). */
export function memoryCache(): Cache & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    async match(request: RequestInfo | URL) {
      const text = store.get(String(request instanceof Request ? request.url : request));
      return text === undefined ? undefined : new Response(text);
    },
    async put(request: RequestInfo | URL, response: Response) {
      store.set(String(request instanceof Request ? request.url : request), await response.text());
    },
  } as unknown as Cache & { store: Map<string, string> };
}

/** A limiter that allows `max` calls per key, and records the keys it saw. */
export function countingLimiter(max = Number.POSITIVE_INFINITY): RateLimiter & { keys: string[] } {
  const counts = new Map<string, number>();
  const keys: string[] = [];
  return {
    keys,
    async limit({ key }) {
      keys.push(key);
      const count = (counts.get(key) ?? 0) + 1;
      counts.set(key, count);
      return { success: count <= max };
    },
  };
}

/** Sizes for a box in the mocked upstream: a 大箱/中箱/小箱 mix that depends on the id. */
export function sizesFor(id: string): BoxSize[] {
  const n = Number(id) % 5;
  return [
    { Deep: 470, Width: 340, High: 270, TotalCount: 6, FreeCount: n },
    { Deep: 470, Width: 140, High: 170, TotalCount: 12, FreeCount: 11 },
    { Deep: 470, Width: 340, High: 170, TotalCount: 12, FreeCount: 10 },
  ];
}

export interface UpstreamCall {
  countryName: string;
  cityName: string;
  ADMId: string;
}

/**
 * A fake Chunghwa Post `filterMapData2`: a district request answers every fixture box in it, an
 * ADMId request that one box, like the real service. Refuses county-only requests outright, so a
 * test fails if the code ever sends one. Other URLs (the site's data files) come from `site`.
 */
export function fakeFetch(options: { site?: Record<string, unknown>; fail?: (call: UpstreamCall) => Response | Error | undefined } = {}) {
  const calls: UpstreamCall[] = [];
  const siteCalls: string[] = [];
  const fn: Fetch = async (input, init) => {
    const url = String(input);
    if (url === UPSTREAM_URL) {
      const call = JSON.parse(String(init?.body)) as UpstreamCall;
      calls.push(call);
      if (!call.cityName && !call.ADMId) throw new Error('test: county-only request sent upstream');
      const failure = options.fail?.(call);
      if (failure instanceof Error) throw failure;
      if (failure) return failure;
      const matches = STORED.filter((box) =>
        call.ADMId ? box.ADMId === call.ADMId : box.country === call.countryName && box.city === call.cityName,
      );
      return Response.json(matches.map((box) => ({ ...box, AdmssInfo: sizesFor(box.ADMId) })));
    }
    siteCalls.push(url);
    const path = new URL(url).pathname;
    const body = options.site?.[path];
    return body === undefined ? new Response('not found', { status: 404 }) : Response.json(body);
  };
  return { fetch: fn, calls, siteCalls };
}

export function liveDeps(overrides: Partial<LiveDeps> = {}): LiveDeps & { pending: Promise<unknown>[] } {
  const pending: Promise<unknown>[] = [];
  return {
    fetch: fakeFetch().fetch,
    cache: memoryCache(),
    cacheOrigin: 'https://mcp.test',
    now: () => 1_000_000,
    waitUntil: (promise) => pending.push(promise),
    clientLimiter: countingLimiter(),
    clientKey: 'client',
    upstreamLimiter: countingLimiter(),
    semaphore: new Semaphore(3),
    pending,
    ...overrides,
  };
}

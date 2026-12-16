import { describe, expect, test } from 'bun:test';
import { countingLimiter, fakeFetch, fixtureData, liveDeps, memoryCache, sizesFor } from '../test/helpers';
import { Semaphore } from './limits';
import { FRESH_SECONDS, liveAvailability, MAX_PARALLEL } from './live';

const data = fixtureData();
const pick = (...ids: string[]) => ids.map((id) => data.byId.get(id)!);

describe('liveAvailability', () => {
  test('batches two boxes of one district into one district request, single boxes by ADMId', async () => {
    const fake = fakeFetch();
    const answers = await liveAvailability(pick('1000', '1001', '696'), liveDeps({ fetch: fake.fetch }));
    expect(fake.calls).toEqual([
      expect.objectContaining({ countryName: '臺北市', cityName: '南港區', ADMId: '' }),
      expect.objectContaining({ countryName: '臺北市', cityName: '', ADMId: '696' }),
    ]);
    expect(answers.map((answer) => answer.id)).toEqual(['1000', '1001', '696']);
    expect(answers[0]).toEqual({ id: '1000', ok: true, sizes: sizesFor('1000'), fetchedAt: 1_000_000, cached: false });
  });

  test('caches every box a district answer holds for 60 s, shared across clients', async () => {
    const cache = memoryCache();
    const fake = fakeFetch();
    const first = liveDeps({ fetch: fake.fetch, cache });
    await liveAvailability(pick('1000', '1001'), first);
    await Promise.all(first.pending);
    // The district answer held all 6 南港 fixture boxes
    expect(cache.store.size).toBe(6);

    const other = liveDeps({ fetch: fake.fetch, cache, clientKey: 'other', now: () => 1_000_000 + (FRESH_SECONDS - 1) * 1000 });
    const answers = await liveAvailability(pick('1331', '694'), other);
    expect(answers.every((answer) => answer.ok && answer.cached)).toBe(true);
    expect(fake.calls).toHaveLength(1);

    const later = liveDeps({ fetch: fake.fetch, cache, now: () => 1_000_000 + FRESH_SECONDS * 1000 });
    await liveAvailability(pick('1331'), later);
    expect(fake.calls).toHaveLength(2);
  });

  test('a client over its limit gets the cached answers and a clear error for the rest', async () => {
    const cache = memoryCache();
    const seed = liveDeps({ cache });
    await liveAvailability(pick('696'), seed);
    await Promise.all(seed.pending);
    const fake = fakeFetch();
    const answers = await liveAvailability(pick('696', '1026'), liveDeps({ cache, fetch: fake.fetch, clientLimiter: countingLimiter(0) }));
    expect(answers[0]).toMatchObject({ ok: true, cached: true });
    expect(answers[1]).toMatchObject({ ok: false, limited: true });
    if (!answers[1].ok) expect(answers[1].error).toContain('Rate limited');
    expect(fake.calls).toHaveLength(0);
  });

  test('cache hits never count against the client limit', async () => {
    const cache = memoryCache();
    const seed = liveDeps({ cache });
    await liveAvailability(pick('696'), seed);
    await Promise.all(seed.pending);
    const limiter = countingLimiter(0);
    await liveAvailability(pick('696'), liveDeps({ cache, clientLimiter: limiter }));
    expect(limiter.keys).toHaveLength(0);
  });

  test('the shared upstream budget stops requests for everyone', async () => {
    const fake = fakeFetch();
    const answers = await liveAvailability(pick('696', '1536'), liveDeps({ fetch: fake.fetch, upstreamLimiter: countingLimiter(1) }));
    expect(fake.calls).toHaveLength(1);
    expect(answers.map((answer) => answer.ok)).toEqual([true, false]);
  });

  test('upstream errors and timeouts become per-box errors, never throws', async () => {
    const timeout = Object.assign(new Error('timed out'), { name: 'TimeoutError' });
    const fake = fakeFetch({ fail: (call) => (call.ADMId === '696' ? new Response('x', { status: 503 }) : call.ADMId === '1536' ? timeout : undefined) });
    const answers = await liveAvailability(pick('696', '1536', '1041'), liveDeps({ fetch: fake.fetch }));
    expect(answers.map((answer) => (answer.ok ? 'ok' : answer.error))).toEqual([
      'Chunghwa Post answered HTTP 503',
      'Chunghwa Post did not answer in time.',
      'ok',
    ]);
  });

  test('a box missing from the answer is reported, not cached', async () => {
    const fake = fakeFetch({ fail: () => Response.json([]) });
    const deps = liveDeps({ fetch: fake.fetch });
    const [answer] = await liveAvailability(pick('696'), deps);
    expect(answer).toMatchObject({ ok: false });
    expect(deps.pending).toHaveLength(0);
  });

  test(`at most ${MAX_PARALLEL} upstream requests in flight`, async () => {
    let inFlight = 0;
    let peak = 0;
    const base = fakeFetch();
    const slow: typeof base.fetch = async (input, init) => {
      inFlight++;
      peak = Math.max(peak, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 5));
      inFlight--;
      return base.fetch(input, init);
    };
    const ids = ['696', '1026', '993', '1536', '1041', '844', '1672', '1456', '1198', '1073'];
    const semaphore = new Semaphore(MAX_PARALLEL);
    await Promise.all([liveAvailability(pick(...ids.slice(0, 5)), liveDeps({ fetch: slow, semaphore })), liveAvailability(pick(...ids.slice(5)), liveDeps({ fetch: slow, semaphore }))]);
    expect(peak).toBeLessThanOrEqual(MAX_PARALLEL);
  });
});

import { describe, expect, test } from 'bun:test';
import { AvailabilityCache } from './availabilityCache';
import { parseAnswers, planRequests, requestBody, requestIds, runLimited } from './availabilityPlan';
import { formatDataDate } from './dataDate';

const sizes = [{ Width: 340, High: 170, Deep: 470, FreeCount: 3, TotalCount: 12 }];

describe('AvailabilityCache', () => {
  test('is fresh within the TTL and stale after', () => {
    let now = 1_000;
    const cache = new AvailabilityCache(60_000, () => now);
    expect(cache.isFresh('a')).toBe(false);
    cache.set('a', sizes);
    expect(cache.get('a')).toEqual({ sizes, fetchedAt: 1_000 });
    now += 59_999;
    expect(cache.isFresh('a')).toBe(true);
    now += 1;
    expect(cache.isFresh('a')).toBe(false);
    // A stale answer is still there to show while asking again
    expect(cache.get('a')?.sizes).toBe(sizes);
  });

  test('takes an explicit time', () => {
    const cache = new AvailabilityCache(10, () => 0);
    cache.set('a', sizes, 100);
    expect(cache.isFresh('a', 105)).toBe(true);
    expect(cache.isFresh('a', 110)).toBe(false);
  });

  test('notifies once per write batch with a new snapshot', () => {
    const cache = new AvailabilityCache();
    let calls = 0;
    const unsubscribe = cache.subscribe(() => calls++);
    const before = cache.snapshot();
    cache.setMany([
      ['a', sizes],
      ['b', sizes],
    ]);
    expect(calls).toBe(1);
    const after = cache.snapshot();
    expect(after).not.toBe(before);
    expect(before.size).toBe(0); // never mutated
    expect(after.get('b')?.sizes).toBe(sizes);
    cache.setMany([]);
    expect(calls).toBe(1);
    expect(cache.snapshot()).toBe(after);
    unsubscribe();
    cache.set('c', sizes);
    expect(calls).toBe(1);
    expect(cache.snapshot().size).toBe(3);
  });
});

describe('planRequests', () => {
  const box = (ADMId: string, city: string, country = '臺北市') => ({ ADMId, country, city });

  test('one district request where two or more boxes share a district', () => {
    expect(planRequests([box('1', '信義區'), box('2', '大安區'), box('3', '信義區')])).toEqual([
      { kind: 'district', county: '臺北市', district: '信義區', ids: ['1', '3'] },
      { kind: 'box', county: '臺北市', id: '2' },
    ]);
  });

  test('keeps same-named districts in different counties apart', () => {
    const plan = planRequests([box('1', '信義區'), box('2', '信義區', '基隆市')]);
    expect(plan).toEqual([
      { kind: 'box', county: '臺北市', id: '1' },
      { kind: 'box', county: '基隆市', id: '2' },
    ]);
  });

  test('asks box by box when the district is unknown (never a whole county)', () => {
    expect(planRequests([box('1', ''), box('2', '')])).toEqual([
      { kind: 'box', county: '臺北市', id: '1' },
      { kind: 'box', county: '臺北市', id: '2' },
    ]);
  });

  test('ignores duplicates and covers every box exactly once', () => {
    const input = [box('1', 'A'), box('1', 'A'), box('2', 'A'), box('3', 'B')];
    const plan = planRequests(input);
    expect(plan.flatMap(requestIds).sort()).toEqual(['1', '2', '3']);
    expect(planRequests([])).toEqual([]);
  });
});

describe('runLimited', () => {
  const deferred = () => {
    let resolve!: () => void;
    const promise = new Promise<void>((r) => {
      resolve = r;
    });
    return { promise, resolve };
  };

  test('never has more than the limit in flight and settles everything', async () => {
    let inFlight = 0;
    let peak = 0;
    const tasks = Array.from({ length: 7 }, (_, i) => async () => {
      inFlight++;
      peak = Math.max(peak, inFlight);
      await new Promise((r) => setTimeout(r, 1));
      inFlight--;
      if (i === 3) throw new Error('boom');
      return i;
    });
    const results = await runLimited(tasks, 3);
    expect(peak).toBe(3);
    expect(results.map((r) => r.status)).toEqual(['fulfilled', 'fulfilled', 'fulfilled', 'rejected', 'fulfilled', 'fulfilled', 'fulfilled']);
    expect(results[6]).toEqual({ status: 'fulfilled', value: 6 });
  });

  test('skips tasks that have not started when aborted', async () => {
    const controller = new AbortController();
    const gate = deferred();
    let started = 0;
    const tasks = Array.from({ length: 4 }, () => async () => {
      started++;
      await gate.promise;
    });
    const run = runLimited(tasks, 1, controller.signal);
    controller.abort();
    gate.resolve();
    const results = await run;
    expect(started).toBe(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(3);
  });

  test('handles no tasks', async () => {
    expect(await runLimited([], 3)).toEqual([]);
  });
});

describe('formatDataDate', () => {
  test('formats in Taiwan time', () => {
    expect(formatDataDate('2026-12-16T06:49:23.609Z')).toBe('2026-12-16');
    // 20:00 UTC is already the next day in Taipei
    expect(formatDataDate('2026-12-16T20:00:00Z')).toBe('2026-12-17');
  });

  test('null for missing or invalid input', () => {
    expect(formatDataDate(undefined)).toBeNull();
    expect(formatDataDate('')).toBeNull();
    expect(formatDataDate('yesterday')).toBeNull();
    expect(formatDataDate(42)).toBeNull();
  });
});

describe('requestBody', () => {
  test('a district request names the county and the district, never an ADMId', () => {
    expect(requestBody({ kind: 'district', county: '臺北市', district: '信義區', ids: ['1', '2'] })).toEqual({
      countryName: '臺北市',
      cityName: '信義區',
      ADMId: '',
      address: '',
      Req_Origin: '',
      Req_Referer: '',
    });
  });

  test('a box request names the county and the ADMId only', () => {
    expect(requestBody({ kind: 'box', county: '臺北市', id: '1000' })).toMatchObject({ countryName: '臺北市', cityName: '', ADMId: '1000' });
  });

  test('refuses anything that would return a whole county', () => {
    expect(() => requestBody({ kind: 'district', county: '臺北市', district: '', ids: ['1', '2'] })).toThrow();
    expect(() => requestBody({ kind: 'box', county: '臺北市', id: '' })).toThrow();
  });
});

describe('parseAnswers', () => {
  test('keeps boxes with a sizes list', () => {
    const sizes = [{ Deep: 470, Width: 340, High: 270, TotalCount: 6, FreeCount: 6 }];
    const answers = parseAnswers([{ ADMId: '1000', AdmssInfo: sizes }, { ADMId: '1001', AdmssInfo: null }, null]);
    expect([...answers]).toEqual([['1000', sizes]]);
  });

  test('throws on anything but an array', () => {
    expect(() => parseAnswers({ error: 'x' })).toThrow('unexpected response');
  });
});

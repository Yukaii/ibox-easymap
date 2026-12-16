import { describe, expect, test } from 'bun:test';
import { BusyError, clientKey, Semaphore, WindowLimiter } from './limits';

describe('WindowLimiter', () => {
  test('allows max per window per key, then resets', async () => {
    let now = 0;
    const limiter = new WindowLimiter(2, 60_000, () => now);
    expect((await limiter.limit({ key: 'a' })).success).toBe(true);
    expect((await limiter.limit({ key: 'a' })).success).toBe(true);
    expect((await limiter.limit({ key: 'a' })).success).toBe(false);
    expect((await limiter.limit({ key: 'b' })).success).toBe(true);
    now = 60_000;
    expect((await limiter.limit({ key: 'a' })).success).toBe(true);
  });
});

describe('clientKey', () => {
  test('a short hash of the IP, never the IP itself', async () => {
    const request = (ip: string) => new Request('https://x/', { headers: { 'cf-connecting-ip': ip } });
    const key = await clientKey(request('203.0.113.7'));
    expect(key).toMatch(/^[0-9a-f]{16}$/);
    expect(key).not.toContain('203');
    expect(await clientKey(request('203.0.113.7'))).toBe(key);
    expect(await clientKey(request('203.0.113.8'))).not.toBe(key);
  });
});

describe('Semaphore', () => {
  test('caps concurrency and hands slots on in order', async () => {
    const semaphore = new Semaphore(2);
    const a = await semaphore.acquire(100);
    const b = await semaphore.acquire(100);
    expect(semaphore.inFlight).toBe(2);
    let gotC = false;
    const c = semaphore.acquire(1000).then((release) => {
      gotC = true;
      return release;
    });
    await Promise.resolve();
    expect(gotC).toBe(false);
    a();
    a(); // releasing twice is harmless
    (await c)();
    expect(gotC).toBe(true);
    b();
    expect(semaphore.inFlight).toBe(0);
  });

  test('gives up with BusyError when no slot frees in time', async () => {
    const semaphore = new Semaphore(1);
    const release = await semaphore.acquire(10);
    await expect(semaphore.acquire(10)).rejects.toBeInstanceOf(BusyError);
    release();
    (await semaphore.acquire(10))();
  });
});

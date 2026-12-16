/**
 * Rate limits and the in-isolate concurrency cap that protect Chunghwa Post's service.
 *
 * In production the limits are Workers Rate Limiting bindings (wrangler.toml `ratelimits`): counters
 * per Cloudflare location, kept by Cloudflare, nothing stored by us. When a binding is missing (a
 * local run without one) `WindowLimiter` stands in: a fixed window per isolate, best effort.
 */

/** The Workers Rate Limiting binding's interface (and `WindowLimiter`'s). */
export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

/** A fixed-window counter per key, in this isolate's memory only. */
export class WindowLimiter implements RateLimiter {
  private windows = new Map<string, { start: number; count: number }>();

  constructor(
    private readonly max: number,
    private readonly periodMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  async limit({ key }: { key: string }): Promise<{ success: boolean }> {
    const now = this.now();
    let window = this.windows.get(key);
    if (!window || now - window.start >= this.periodMs) {
      if (this.windows.size > 1000) this.prune(now);
      window = { start: now, count: 0 };
      this.windows.set(key, window);
    }
    window.count++;
    return { success: window.count <= this.max };
  }

  private prune(now: number) {
    for (const [key, window] of this.windows) if (now - window.start >= this.periodMs) this.windows.delete(key);
  }
}

/**
 * The rate-limit key for a client: a truncated SHA-256 of its IP, so the address itself is never
 * handed to anything, even the limiter. Not stored or logged.
 */
export async function clientKey(request: Request): Promise<string> {
  const ip = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-real-ip') ?? 'unknown';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`ibox-mcp:${ip}`));
  return [...new Uint8Array(digest).slice(0, 8)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export class BusyError extends Error {}

/**
 * At most `max` upstream requests in flight in this isolate, across all clients. A request waits up
 * to `timeoutMs` for a slot, then fails with BusyError rather than queueing without bound.
 */
export class Semaphore {
  private active = 0;
  private waiting: (() => void)[] = [];

  constructor(private readonly max: number) {}

  get inFlight() {
    return this.active;
  }

  acquire(timeoutMs: number): Promise<() => void> {
    const release = () => {
      const next = this.waiting.shift();
      if (next) next();
      else this.active--;
    };
    if (this.active < this.max) {
      this.active++;
      return Promise.resolve(once(release));
    }
    return new Promise((resolve, reject) => {
      const grant = () => {
        clearTimeout(timer);
        resolve(once(release));
      };
      const timer = setTimeout(() => {
        this.waiting = this.waiting.filter((waiter) => waiter !== grant);
        reject(new BusyError('too many live requests in flight'));
      }, timeoutMs);
      this.waiting.push(grant);
    });
  }
}

function once(fn: () => void): () => void {
  let done = false;
  return () => {
    if (!done) {
      done = true;
      fn();
    }
  };
}

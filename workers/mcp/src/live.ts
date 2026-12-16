import type { BoxSize, IBoxBoxLocation } from '../../../src/types';
import { type AvailabilityRequest, parseAnswers, planRequests, requestBody, requestIds, runLimited } from '../../../src/utils/availabilityPlan';
import type { Fetch } from './data';
import { BusyError, type RateLimiter, type Semaphore } from './limits';

/**
 * Live availability from Chunghwa Post's `filterMapData2`, asked server-side (no CORS) with the
 * app's request budget (AGENTS.md, "Upstream request budget"): only for boxes a tool call names,
 * batched by district with the app's planner (never a whole county), every answer kept 60 s in
 * the Cache API and shared by all clients, at most MAX_PARALLEL requests in flight per isolate,
 * each with a timeout. A client over its limit still gets whatever is cached. Nothing polls.
 */
export const UPSTREAM_URL = 'https://ezpost.post.gov.tw/ibox/E_MAP/filterMapData2';
export const FRESH_SECONDS = 60;
export const UPSTREAM_TIMEOUT_MS = 8000;
/** How long a request waits for one of the MAX_PARALLEL slots before giving up. */
export const SLOT_WAIT_MS = 5000;
export const MAX_PARALLEL = 3;

export interface LiveDeps {
  fetch: Fetch;
  cache: Cache | null;
  /** Prefix for the Cache API keys (the Worker's own origin). */
  cacheOrigin: string;
  now: () => number;
  waitUntil: (promise: Promise<unknown>) => void;
  /** Per client: tool calls that need Chunghwa Post (cache misses). */
  clientLimiter: RateLimiter;
  clientKey: string;
  /** All clients together: requests sent to Chunghwa Post. */
  upstreamLimiter: RateLimiter;
  semaphore: Semaphore;
}

export type LiveAnswer =
  | { id: string; ok: true; sizes: BoxSize[]; fetchedAt: number; cached: boolean }
  | { id: string; ok: false; error: string; limited?: boolean };

export class LimitedError extends Error {}

const cacheKey = (deps: LiveDeps, id: string) => `${deps.cacheOrigin}/__cache/availability/${encodeURIComponent(id)}`;

async function readCached(deps: LiveDeps, id: string): Promise<{ sizes: BoxSize[]; fetchedAt: number } | null> {
  const hit = await deps.cache?.match(cacheKey(deps, id));
  if (!hit) return null;
  const value = (await hit.json().catch(() => null)) as { sizes?: unknown; fetchedAt?: unknown } | null;
  if (!Array.isArray(value?.sizes) || typeof value.fetchedAt !== 'number') return null;
  if (deps.now() - value.fetchedAt >= FRESH_SECONDS * 1000) return null;
  return { sizes: value.sizes as BoxSize[], fetchedAt: value.fetchedAt };
}

function writeCached(deps: LiveDeps, id: string, sizes: BoxSize[], fetchedAt: number): void {
  if (!deps.cache) return;
  const response = new Response(JSON.stringify({ sizes, fetchedAt }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${FRESH_SECONDS}` },
  });
  deps.waitUntil(deps.cache.put(cacheKey(deps, id), response).catch(() => undefined));
}

/** One planned request to Chunghwa Post, inside a concurrency slot, the shared budget and a timeout. */
export async function fetchUpstream(deps: LiveDeps, request: AvailabilityRequest): Promise<Map<string, BoxSize[]>> {
  const body = JSON.stringify(requestBody(request));
  if (!(await deps.upstreamLimiter.limit({ key: 'upstream' })).success) throw new LimitedError('shared upstream budget used up');
  const release = await deps.semaphore.acquire(SLOT_WAIT_MS);
  try {
    const response = await deps.fetch(UPSTREAM_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'iBox-EasyMap-MCP/1.0 (+https://ibox.yukai.dev)' },
      body,
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Chunghwa Post answered HTTP ${response.status}`);
    return parseAnswers(await response.json());
  } finally {
    release();
  }
}

const LIMITED = 'Rate limited: too many live lookups right now. Try again in a minute; the static info (get_ibox) still works.';

function describe(reason: unknown): { error: string; limited?: boolean } {
  if (reason instanceof LimitedError) return { error: LIMITED, limited: true };
  if (reason instanceof BusyError) return { error: 'Busy: too many live lookups in flight. Try again in a few seconds.', limited: true };
  if (reason instanceof Error && (reason.name === 'TimeoutError' || reason.name === 'AbortError')) return { error: 'Chunghwa Post did not answer in time.' };
  if (reason instanceof Error && reason.message.startsWith('Chunghwa Post')) return { error: reason.message };
  return { error: 'Could not reach Chunghwa Post.' };
}

/** Availability for each box, in the order given: from the 60 s cache, else asked upstream. */
export async function liveAvailability(boxes: readonly IBoxBoxLocation[], deps: LiveDeps): Promise<LiveAnswer[]> {
  const answers = new Map<string, LiveAnswer>();
  const cached = await Promise.all(boxes.map((box) => readCached(deps, box.ADMId)));
  const misses = boxes.filter((box, index) => {
    const hit = cached[index];
    if (hit) answers.set(box.ADMId, { id: box.ADMId, ok: true, ...hit, cached: true });
    return !hit;
  });

  if (misses.length > 0) {
    const plan = planRequests(misses);
    if (!(await deps.clientLimiter.limit({ key: deps.clientKey })).success) {
      for (const box of misses) answers.set(box.ADMId, { id: box.ADMId, ok: false, error: LIMITED, limited: true });
    } else {
      const results = await runLimited(
        plan.map((request) => () => fetchUpstream(deps, request)),
        MAX_PARALLEL,
      );
      const fetchedAt = deps.now();
      results.forEach((result, index) => {
        const ids = requestIds(plan[index]);
        if (result.status === 'rejected') {
          for (const id of ids) answers.set(id, { id, ok: false, ...describe(result.reason) });
          return;
        }
        // A district answer holds every box there: cache them all for the next caller
        for (const [id, sizes] of result.value) writeCached(deps, id, sizes, fetchedAt);
        for (const id of ids) {
          const sizes = result.value.get(id);
          answers.set(
            id,
            sizes
              ? { id, ok: true, sizes, fetchedAt, cached: false }
              : { id, ok: false, error: 'Chunghwa Post returned no availability for this box (it may be out of service).' },
          );
        }
      });
    }
  }
  return boxes.map((box) => answers.get(box.ADMId)!);
}

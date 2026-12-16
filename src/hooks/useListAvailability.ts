import { useEffect, useState, useSyncExternalStore } from 'react';
import { fetchAvailability } from '../api';
import type { BoxSize, IBoxBoxLocation } from '../types';
import { availabilityCache as cache, FRESH_MS } from '../utils/availabilityCache';
import { planRequests, requestIds, runLimited } from '../utils/availabilityPlan';
import { sortBySize } from '../utils/boxSize';
import { useNow } from './useNow';

export type RowAvailability =
  | { status: 'ready'; sizes: BoxSize[]; fetchedAt: number }
  /** Asking (again): `sizes` is the previous answer, if any, shown dimmed meanwhile */
  | { status: 'loading'; sizes?: BoxSize[] }
  | { status: 'error' };

/** Wait for the list to settle (a map pan, a GPS update) before asking */
const SETTLE_MS = 400;
/** At most this many upstream requests in flight: it's a government service */
const CONCURRENCY = 3;

const union = (set: ReadonlySet<string>, ids: string[]) => new Set([...set, ...ids]);
const without = (set: ReadonlySet<string>, ids: string[]) => {
  const next = new Set(set);
  for (const id of ids) next.delete(id);
  return next;
};

/**
 * Live availability for a handful of list rows. Asks only for boxes with no current answer,
 * batched per district (see availabilityPlan.ts), when the set of boxes changes, and when the
 * visitor taps refresh (which re-asks only for answers older than the cache TTL, and failures).
 * Never polls: the clock only decides whether refresh is worth offering. Leaving (`enabled`
 * false or other boxes) aborts what's in flight.
 */
export function useListAvailability(boxes: readonly IBoxBoxLocation[], enabled: boolean) {
  const entries = useSyncExternalStore(cache.subscribe, cache.snapshot);
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set());
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const [refreshes, setRefreshes] = useState(0);
  const now = useNow(15_000);

  // What to ask for, as a stable string: the effect re-runs only when the set really changes
  const wanted = enabled
    ? JSON.stringify(
        boxes
          .map((box) => [box.ADMId, box.country, box.city])
          .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)),
      )
    : '';

  useEffect(() => {
    if (!wanted) return;
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => {
        const due = (JSON.parse(wanted) as [string, string, string][])
          .filter(([id]) => !cache.isFresh(id))
          .map(([ADMId, country, city]) => ({ ADMId, country, city }));
        if (due.length === 0) return;
        const dueIds = due.map((box) => box.ADMId);
        if (!navigator.onLine) {
          setFailed((set) => union(set, dueIds));
          return;
        }
        setFailed((set) => without(set, dueIds));
        setPending((set) => union(set, dueIds));
        const tasks = planRequests(due).map((request) => () =>
          fetchAvailability(request, controller.signal).then(
            (answers) => {
              cache.setMany([...answers].map(([id, sizes]): [string, BoxSize[]] => [id, sortBySize(sizes)]));
              const missing = requestIds(request).filter((id) => !answers.has(id));
              if (missing.length > 0) setFailed((set) => union(set, missing));
            },
            () => {
              if (!controller.signal.aborted) setFailed((set) => union(set, requestIds(request)));
            },
          ),
        );
        runLimited(tasks, CONCURRENCY, controller.signal).then(() => setPending((set) => without(set, dueIds)));
      },
      refreshes > 0 ? 0 : SETTLE_MS,
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [wanted, refreshes]);

  const get = (id: string): RowAvailability => {
    const entry = entries.get(id);
    if (entry) return pending.has(id) ? { status: 'loading', sizes: entry.sizes } : { status: 'ready', ...entry };
    if (failed.has(id)) return { status: 'error' };
    return { status: 'loading' };
  };

  let updatedAt: number | null = null;
  let stale = false;
  for (const box of boxes) {
    if (failed.has(box.ADMId)) stale = true;
    const entry = entries.get(box.ADMId);
    if (!entry) continue;
    updatedAt = updatedAt === null ? entry.fetchedAt : Math.min(updatedAt, entry.fetchedAt);
    if (now - entry.fetchedAt >= FRESH_MS) stale = true;
  }

  return {
    get,
    /** When the oldest answer shown was fetched */
    updatedAt,
    loading: boxes.some((box) => pending.has(box.ADMId)),
    /** Something is older than the TTL or failed, so a refresh would ask again */
    canRefresh: enabled && stale,
    refresh: () => setRefreshes((n) => n + 1),
  };
}

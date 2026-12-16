import { useEffect, useState } from 'react';
import { fetchBoxAvailability } from '../api';
import type { BoxSize, IBoxBoxLocation } from '../types';
import { track } from '../utils/analytics';
import { availabilityCache as cache } from '../utils/availabilityCache';
import { sortBySize } from '../utils/boxSize';

export type AvailabilityState =
  | { status: 'loading'; sizes: BoxSize[] | null; fetchedAt: number | null }
  | { status: 'ready'; sizes: BoxSize[]; fetchedAt: number }
  | { status: 'error' | 'offline'; sizes: BoxSize[] | null; fetchedAt: number | null };

/**
 * Re-opening a box within the cache's TTL shows the last answer instead of asking again. The
 * cache is shared with the list badges, so a box the list just fetched opens instantly.
 */
function initial(box: IBoxBoxLocation): AvailabilityState {
  const cached = cache.get(box.ADMId);
  if (cached && cache.isFresh(box.ADMId)) return { status: 'ready', ...cached };
  return { status: 'loading', sizes: cached?.sizes ?? null, fetchedAt: cached?.fetchedAt ?? null };
}

/**
 * Live free/total per locker size for one box. Keeps the previous answer on screen while
 * refreshing, and reports `offline` without asking when the browser knows it has no network.
 */
export function useAvailability(box: IBoxBoxLocation) {
  const [state, setState] = useState<AvailabilityState>(() => initial(box));
  const [request, setRequest] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const current = initial(box);
    if (request === 0 && current.status === 'ready') {
      setState(current);
      return;
    }
    if (!navigator.onLine) {
      track('availability_error', { reason: 'offline' });
      setState({ ...current, status: 'offline' });
      return;
    }
    setState({ ...current, status: 'loading' });
    fetchBoxAvailability(box.ADMId, box.country).then((sizes) => {
      if (cancelled) return;
      if (!sizes) {
        track('availability_error', { reason: navigator.onLine ? 'upstream' : 'offline' });
        setState((s) => ({ status: navigator.onLine ? 'error' : 'offline', sizes: s.sizes, fetchedAt: s.fetchedAt }));
        return;
      }
      setState({ status: 'ready', ...cache.set(box.ADMId, sortBySize(sizes)) });
    });
    return () => {
      cancelled = true;
    };
  }, [box, request]);

  // Coming back online after an offline answer asks again
  useEffect(() => {
    if (state.status !== 'offline') return;
    const onOnline = () => setRequest((n) => n + 1);
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [state.status]);

  return { ...state, refresh: () => setRequest((n) => n + 1) };
}

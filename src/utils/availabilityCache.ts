import type { BoxSize } from '../types';

export interface CachedAvailability {
  sizes: BoxSize[];
  fetchedAt: number;
}

/** How long an answer counts as current: re-opening a box or the list within this doesn't ask again. */
export const FRESH_MS = 60_000;

/**
 * Live availability per ADMId, shared by the box detail and the list badges, so a district
 * fetched for the list opens instantly in the detail and a refresh in the detail updates the
 * list. Copy-on-write: every write replaces the map, so `snapshot()` is a value React (and React
 * Compiler, which assumes module state never changes) can compare with `useSyncExternalStore`.
 */
export class AvailabilityCache {
  private entries: ReadonlyMap<string, CachedAvailability> = new Map();
  private listeners = new Set<() => void>();

  constructor(
    private readonly ttl = FRESH_MS,
    private readonly now: () => number = Date.now,
  ) {}

  get(id: string): CachedAvailability | undefined {
    return this.entries.get(id);
  }

  isFresh(id: string, at = this.now()): boolean {
    const entry = this.entries.get(id);
    return entry !== undefined && at - entry.fetchedAt < this.ttl;
  }

  /** Stores several answers at once and notifies listeners once. */
  setMany(answers: Iterable<[string, BoxSize[]]>, fetchedAt = this.now()): void {
    const batch = [...answers];
    if (batch.length === 0) return;
    const next = new Map(this.entries);
    for (const [id, sizes] of batch) next.set(id, { sizes, fetchedAt });
    this.entries = next;
    for (const listener of this.listeners) listener();
  }

  set(id: string, sizes: BoxSize[], fetchedAt = this.now()): CachedAvailability {
    this.setMany([[id, sizes]], fetchedAt);
    return this.entries.get(id)!;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** The current entries; a new object after every write, never mutated. */
  snapshot = (): ReadonlyMap<string, CachedAvailability> => this.entries;
}

export const availabilityCache = new AvailabilityCache();

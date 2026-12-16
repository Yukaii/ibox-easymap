/**
 * Starred boxes, by ADMId, in the order they were starred. localStorage only: no account, no
 * server. Ids that no longer exist in the data are kept (the list shows them as 已停用 so the
 * visitor can remove them) rather than dropped silently, since a box can come back next month.
 */

export const FAVOURITES_KEY = 'ibox.favourites';
/** A list this long is already more than a "常用" section can show usefully */
export const MAX_FAVOURITES = 50;

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function local(): Store | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Unique, non-empty string ids from whatever was stored; anything else becomes `[]`. */
export function parseFavourites(raw: string | null | undefined): string[] {
  if (!raw) return [];
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];
  const ids = value.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
  return [...new Set(ids)].slice(0, MAX_FAVOURITES);
}

/** Adds the id at the end, or removes it if it's already there. Doesn't mutate. */
export function toggleFavourite(ids: readonly string[], id: string): string[] {
  if (ids.includes(id)) return ids.filter((x) => x !== id);
  return [...ids, id].slice(-MAX_FAVOURITES);
}

export function readFavourites(storage: Store | null = local()): string[] {
  try {
    return parseFavourites(storage?.getItem(FAVOURITES_KEY));
  } catch {
    return [];
  }
}

export function writeFavourites(ids: readonly string[], storage: Store | null = local()): void {
  try {
    if (ids.length > 0) storage?.setItem(FAVOURITES_KEY, JSON.stringify(ids));
    else storage?.removeItem(FAVOURITES_KEY);
  } catch {
    // Storage full or blocked: the stars just won't survive a reload
  }
}

import { describe, expect, test } from 'bun:test';
import { FAVOURITES_KEY, MAX_FAVOURITES, parseFavourites, readFavourites, toggleFavourite, writeFavourites } from './favourites';

describe('parseFavourites', () => {
  test('reads a stored list of ids', () => {
    expect(parseFavourites('["1000","307"]')).toEqual(['1000', '307']);
  });

  test('treats anything malformed as empty', () => {
    expect(parseFavourites(null)).toEqual([]);
    expect(parseFavourites('')).toEqual([]);
    expect(parseFavourites('not json')).toEqual([]);
    expect(parseFavourites('{"a":1}')).toEqual([]);
    expect(parseFavourites('"1000"')).toEqual([]);
  });

  test('drops non-strings, blanks and duplicates, keeping the first order', () => {
    expect(parseFavourites('["1", 2, null, "", "  ", "3", "1"]')).toEqual(['1', '3']);
  });

  test('caps the list', () => {
    const many = JSON.stringify(Array.from({ length: MAX_FAVOURITES + 10 }, (_, i) => String(i)));
    expect(parseFavourites(many)).toHaveLength(MAX_FAVOURITES);
  });
});

describe('toggleFavourite', () => {
  test('adds at the end, removes when present', () => {
    expect(toggleFavourite(['1'], '2')).toEqual(['1', '2']);
    expect(toggleFavourite(['1', '2'], '1')).toEqual(['2']);
  });

  test("doesn't mutate", () => {
    const ids = ['1'];
    toggleFavourite(ids, '2');
    expect(ids).toEqual(['1']);
  });

  test('drops the oldest past the cap', () => {
    const full = Array.from({ length: MAX_FAVOURITES }, (_, i) => String(i));
    const next = toggleFavourite(full, 'new');
    expect(next).toHaveLength(MAX_FAVOURITES);
    expect(next[0]).toBe('1');
    expect(next.at(-1)).toBe('new');
  });
});

describe('storage', () => {
  const memory = () => {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
      data,
    };
  };

  test('round-trips, and removes the key when empty', () => {
    const store = memory();
    writeFavourites(['1', '2'], store);
    expect(store.data.get(FAVOURITES_KEY)).toBe('["1","2"]');
    expect(readFavourites(store)).toEqual(['1', '2']);
    writeFavourites([], store);
    expect(store.data.has(FAVOURITES_KEY)).toBe(false);
  });

  test('survives missing or blocked storage', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {},
    };
    expect(readFavourites(blocked)).toEqual([]);
    expect(() => writeFavourites(['1'], blocked)).not.toThrow();
    expect(readFavourites(null)).toEqual([]);
  });
});

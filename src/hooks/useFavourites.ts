import { useEffect, useState } from 'react';
import { FAVOURITES_KEY, readFavourites, toggleFavourite, writeFavourites } from '../utils/favourites';

/** Starred box ids in localStorage (`ibox.favourites`), kept in step across open tabs. */
export function useFavourites() {
  const [ids, setIds] = useState<string[]>(readFavourites);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === FAVOURITES_KEY || event.key === null) setIds(readFavourites());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const save = (next: string[]) => {
    setIds(next);
    writeFavourites(next);
  };

  return {
    ids,
    has: (id: string) => ids.includes(id),
    /** Returns whether the box is starred afterwards */
    toggle: (id: string) => {
      const next = toggleFavourite(ids, id);
      save(next);
      return next.includes(id);
    },
    remove: (id: string) => save(ids.filter((x) => x !== id)),
  };
}

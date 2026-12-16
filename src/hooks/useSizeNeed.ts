import { useState } from 'react';
import { readSizeNeed, type SizeNeed, writeSizeNeed } from '../utils/sizeNeed';

/** The locker size the visitor needs, remembered in localStorage (`ibox.sizeNeed`). */
export function useSizeNeed() {
  const [need, setNeedState] = useState<SizeNeed | null>(readSizeNeed);
  const setNeed = (next: SizeNeed | null) => {
    setNeedState(next);
    writeSizeNeed(next);
  };
  return [need, setNeed] as const;
}

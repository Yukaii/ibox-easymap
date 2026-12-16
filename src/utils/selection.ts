/**
 * The open box is kept in sessionStorage so a reload, or the OS restoring a killed tab while the
 * visitor walks over, reopens it. A fresh visit starts fresh, and it never goes into the URL: only
 * a link the visitor deliberately shares carries `?box=` (see links.ts).
 */

const KEY = 'ibox.selected';

type SessionStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function session(): SessionStorage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function readSelectedBox(storage: SessionStorage | null = session()): string | null {
  try {
    return storage?.getItem(KEY) || null;
  } catch {
    return null;
  }
}

export function writeSelectedBox(admId: string | null, storage: SessionStorage | null = session()): void {
  try {
    if (admId) storage?.setItem(KEY, admId);
    else storage?.removeItem(KEY);
  } catch {
    // Storage full or blocked: the selection just won't survive a reload
  }
}

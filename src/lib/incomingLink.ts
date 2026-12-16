import { takeLinkParams } from '../utils/links';

declare global {
  interface Window {
    /** A shared link's `box` and `lang`, taken out of the address by index.html's first script */
    __incomingLink?: Partial<Record<'box' | 'lang', string>>;
  }
}

let taken: { boxId: string | null; lang: string | null } | null = null;

/**
 * A shared link's `?box=` and `?lang=`, read once, before anything renders. index.html's first
 * script (#incoming-link) has already removed them from the address bar, before Google Analytics
 * could see them; after that the open box lives in sessionStorage and the language in React
 * state (a link's language is never saved, so it doesn't change the visitor's own setting).
 * Without that script (it failed, or a test) the URL is cleaned here instead.
 */
export function incomingLink(): { boxId: string | null; lang: string | null } {
  if (!taken) {
    const handed = window.__incomingLink;
    if (handed) {
      taken = { boxId: handed.box?.trim() || null, lang: handed.lang?.trim() || null };
    } else {
      const { boxId, lang, cleanUrl } = takeLinkParams(window.location.href);
      if (cleanUrl !== window.location.href) window.history.replaceState(window.history.state, '', cleanUrl);
      taken = { boxId, lang };
    }
  }
  return taken;
}

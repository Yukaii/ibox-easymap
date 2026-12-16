import { takeLinkParams } from '../utils/links';

let taken: { boxId: string | null; lang: string | null } | null = null;

/**
 * A shared link's `?box=` and `?lang=`, read once, before anything renders, and then removed from
 * the address bar: after that the open box lives in sessionStorage and the language in React state
 * (a link's language is never saved, so it doesn't change the visitor's own setting).
 */
export function incomingLink(): { boxId: string | null; lang: string | null } {
  if (!taken) {
    const { boxId, lang, cleanUrl } = takeLinkParams(window.location.href);
    if (cleanUrl !== window.location.href) window.history.replaceState(window.history.state, '', cleanUrl);
    taken = { boxId, lang };
  }
  return taken;
}

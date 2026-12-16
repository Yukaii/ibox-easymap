/**
 * Campaign tags (`utm_*`) say how this visit started, so they must not travel further: a box
 * shared by someone who came from a newsletter isn't another click on that newsletter.
 */

/** The same URL without `utm_*` parameters; everything else, the hash included, stays as written. */
export function withoutUtm(href: string): string {
  const url = new URL(href);
  if (!url.search) return href;
  const pairs = url.search.slice(1).split('&');
  const kept = pairs.filter((pair) => !/^utm_/i.test(pair));
  if (kept.length === pairs.length) return href;
  url.search = kept.join('&');
  return url.toString();
}

/**
 * Drops the tags from the address bar once Google Analytics has read them.
 *
 * gtag.js loads late and works through its queue in order, so a `get` queued behind the page's
 * `config` is answered only after the landing page view was sent with the tagged URL. If gtag.js
 * is blocked or never arrives there is no answer, and the URL stays as it is.
 */
export function cleanUtmAfterAnalytics(measurementId: string | undefined): void {
  if (!measurementId || typeof window.gtag !== 'function' || withoutUtm(window.location.href) === window.location.href) return;
  window.gtag('get', measurementId, 'session_id', () => {
    const clean = withoutUtm(window.location.href);
    if (clean === window.location.href) return;
    // gtag.js wraps `history.replaceState` to count URL changes as page views. This isn't one, so
    // call the browser's own method.
    History.prototype.replaceState.call(window.history, window.history.state, '', clean);
  });
}

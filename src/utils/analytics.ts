/**
 * Google Analytics 4 events, the only way the app talks to analytics.
 *
 * GA is off unless the build had `VITE_GA_MEASUREMENT_ID` (see scripts/analytics.ts): then the
 * inline script in index.html defines `window.gtag`, and `track()` queues onto it; otherwise there
 * is no `window.gtag` and every call is a no-op.
 *
 * Every event and every value it may carry is listed in `EVENTS`, and `track()` drops anything
 * else at run time too: no event can carry search text, coordinates, addresses, box IDs or any
 * other free text. /privacy/ (scripts/seo/privacy.ts) names each event; a test keeps them in step,
 * and any change here must update that page and `PRIVACY_UPDATED` in the same change.
 */
import { SUPPORTED_LOCALES } from '../i18n/locales';
import { SIZE_NEEDS } from './sizeNeed';

/** Result counts in coarse buckets: enough to tell "nothing", "one", "a few" and "too many" apart. */
export const RESULT_BUCKETS = ['0', '1', '2-10', '11-100', '100+'] as const;
export const PLATFORMS = ['android', 'ios', 'other'] as const;

export const EVENTS = {
  /** A box opened, and from where */
  select_box: { source: ['map', 'list', 'search', 'favourites', 'shared_link'] },
  /** A size chosen in the "I need a ___ locker" chips (`any` = cleared) */
  size_filter: { size: ['any', ...SIZE_NEEDS] },
  favourite: { action: ['add', 'remove'] },
  /** The outcome of a tap on "locate me" */
  locate: { result: ['granted', 'denied', 'error'] },
  directions: { provider: ['google', 'apple'] },
  /** `share_sheet`: the system share sheet; `copy`: the link was copied instead */
  share: { content_type: ['box', 'site'], method: ['share_sheet', 'copy'] },
  /** The link to Chunghwa Post's own locker finder */
  open_official: {},
  /**
   * A search used: how many boxes matched, and what was picked (an area suggestion, a box, all
   * results, or nothing matched). Never the text: people type their own address.
   */
  search: { results: RESULT_BUCKETS, choice: ['area', 'box', 'all', 'none'] },
  /** A language picked in the menu */
  language: { locale: SUPPORTED_LOCALES },
  pwa_install: { platform: PLATFORMS, outcome: ['accepted', 'dismissed'] },
  /** The app opened from the home screen */
  pwa_launch: { platform: PLATFORMS },
  /** The live availability of an open box couldn't be fetched */
  availability_error: { reason: ['offline', 'upstream'] },
} as const satisfies Record<string, Record<string, readonly string[]>>;

export type EventName = keyof typeof EVENTS;
export type EventParams<N extends EventName> = { [K in keyof (typeof EVENTS)[N]]: (typeof EVENTS)[N][K] extends readonly (infer V)[] ? V : never };

type GtagParams = Record<string, string>;

declare global {
  interface Window {
    /** Defined by index.html's inline script only when analytics is on */
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

/** The params as sent: only the ones `EVENTS` lists for this event, with a listed value. */
export function allowedParams(name: string, params: Record<string, unknown> = {}): GtagParams | null {
  if (!Object.hasOwn(EVENTS, name)) return null;
  const allowed: Record<string, readonly string[]> = EVENTS[name as EventName];
  const sent: GtagParams = {};
  for (const [key, value] of Object.entries(params)) {
    if (Object.hasOwn(allowed, key) && typeof value === 'string' && allowed[key].includes(value)) sent[key] = value;
  }
  return sent;
}

/** Sends a GA4 event; a no-op when analytics is off, and it never throws. */
export function track<N extends EventName>(name: N, ...[params]: keyof EventParams<N> extends never ? [] : [EventParams<N>]): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  const sent = allowedParams(name, params);
  if (!sent) return;
  try {
    window.gtag('event', name, sent);
  } catch {
    // Analytics never gets in the way of the app
  }
}

export function resultBucket(results: number): (typeof RESULT_BUCKETS)[number] {
  if (results <= 0) return '0';
  if (results === 1) return '1';
  if (results <= 10) return '2-10';
  if (results <= 100) return '11-100';
  return '100+';
}

interface PropagationEvent {
  stopPropagation: () => void;
}

/**
 * Handlers for a link whose URL holds a place (directions: coordinates and a box's name). gtag.js
 * listens for clicks on `document` and reports links to other sites as `click` events with their
 * full `link_url`. Stopping the click at React's root keeps it from that listener; the link works
 * as before, and `onClick` can still send the app's own event (which names only the provider).
 */
export function untrackedLink<E extends PropagationEvent>(onClick?: (event: E) => void) {
  return {
    onClick: (event: E) => {
      event.stopPropagation();
      onClick?.(event);
    },
    // A middle-click opens a new tab without a `click`; gtag.js listens for this too
    onAuxClick: (event: E) => event.stopPropagation(),
  };
}

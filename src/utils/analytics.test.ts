import { afterEach, describe, expect, test } from 'bun:test';
import { allowedParams, EVENTS, resultBucket, track, untrackedLink } from './analytics';

const win = globalThis as unknown as { window?: { gtag?: (...args: unknown[]) => void } };
const calls: unknown[][] = [];

function analyticsOn() {
  win.window = { gtag: (...args: unknown[]) => calls.push(args) };
}

afterEach(() => {
  delete win.window;
  calls.length = 0;
});

describe('track', () => {
  test('is a no-op when analytics is off (no window, or no gtag)', () => {
    expect(() => track('open_official')).not.toThrow();
    win.window = {};
    track('select_box', { source: 'map' });
    expect(calls).toEqual([]);
  });

  test('sends the event with its params', () => {
    analyticsOn();
    track('select_box', { source: 'search' });
    track('open_official');
    expect(calls).toEqual([
      ['event', 'select_box', { source: 'search' }],
      ['event', 'open_official', {}],
    ]);
  });

  test('drops params and values the allowlist does not name, whatever the caller passes', () => {
    analyticsOn();
    const loose = track as unknown as (name: string, params: Record<string, unknown>) => void;
    loose('search', { results: '2-10', choice: 'box', search_term: '台北市信義區市府路1號' });
    loose('select_box', { source: '25.0375,121.5645', box_id: '1234' });
    loose('directions', { provider: 'https://www.google.com/maps/dir/?api=1&destination=25.03,121.56' });
    loose('not_an_event', { anything: 'x' });
    expect(calls).toEqual([
      ['event', 'search', { results: '2-10', choice: 'box' }],
      ['event', 'select_box', {}],
      ['event', 'directions', {}],
    ]);
  });

  test('never throws, even if gtag does', () => {
    win.window = {
      gtag: () => {
        throw new Error('blocked');
      },
    };
    expect(() => track('locate', { result: 'denied' })).not.toThrow();
  });
});

describe('EVENTS allowlist', () => {
  // Every value is a short code from a fixed list: no event can carry search text, an address,
  // coordinates or a box ID, because none of those can be spelled this way.
  test('every parameter takes only short, fixed codes (no free text, numbers or coordinates)', () => {
    for (const [name, params] of Object.entries(EVENTS)) {
      expect(name).toMatch(/^[a-z][a-z_]{2,39}$/);
      for (const [param, values] of Object.entries(params as Record<string, readonly string[]>)) {
        expect(param).toMatch(/^[a-z][a-z_]{2,39}$/);
        expect(param).not.toMatch(/term|query|text|^lat|^lng|^lon|coord|address|name|_id$|url|location/);
        expect(values.length).toBeGreaterThan(0);
        expect(values.length).toBeLessThanOrEqual(12);
        for (const value of values) {
          expect(value).toMatch(/^(?:[a-z][a-z_-]{1,19}|[a-z]{2,3}-[A-Z]{2}|\d+(?:-\d+|\+)?)$/);
          expect(value).not.toMatch(/\./);
        }
      }
    }
  });

  test('allowedParams keeps only listed keys with listed values', () => {
    expect(allowedParams('size_filter', { size: 'large', extra: 'x' })).toEqual({ size: 'large' });
    expect(allowedParams('size_filter', { size: 'huge' })).toEqual({});
    expect(allowedParams('language', { locale: 'zh-TW' })).toEqual({ locale: 'zh-TW' });
    expect(allowedParams('toString', {})).toBeNull();
    expect(allowedParams('nope', {})).toBeNull();
  });
});

test('resultBucket', () => {
  expect([0, 1, 2, 10, 11, 100, 101, 2342].map(resultBucket)).toEqual(['0', '1', '2-10', '2-10', '11-100', '11-100', '100+', '100+']);
  for (const bucket of [0, 1, 5, 50, 500].map(resultBucket)) expect(EVENTS.search.results).toContain(bucket);
});

describe('untrackedLink', () => {
  test('stops clicks and middle-clicks from reaching document listeners, and still runs onClick', () => {
    let clicked = 0;
    let stopped = 0;
    const event = { stopPropagation: () => stopped++ };
    const handlers = untrackedLink(() => clicked++);
    handlers.onClick(event);
    handlers.onAuxClick(event);
    expect(clicked).toBe(1);
    expect(stopped).toBe(2);
  });
});

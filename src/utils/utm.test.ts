import { afterEach, describe, expect, test } from 'bun:test';
import { boxShareUrl } from './links';
import { cleanUtmAfterAnalytics, withoutUtm } from './utm';

describe('withoutUtm', () => {
  test('drops utm_* and keeps everything else as written', () => {
    expect(withoutUtm('https://ibox.yukai.dev/?utm_source=threads&utm_medium=social')).toBe('https://ibox.yukai.dev/');
    expect(withoutUtm('https://ibox.yukai.dev/?a=%20b&UTM_Campaign=x#en')).toBe('https://ibox.yukai.dev/?a=%20b#en');
    const untouched = 'https://ibox.yukai.dev/taipei/?ref=x';
    expect(withoutUtm(untouched)).toBe(untouched);
    expect(withoutUtm('https://ibox.yukai.dev/')).toBe('https://ibox.yukai.dev/');
  });

  test('share links never carry the visit’s campaign tags', () => {
    expect(boxShareUrl('https://ibox.yukai.dev/?utm_source=newsletter&utm_medium=email', '1234', 'en')).toBe('https://ibox.yukai.dev/?box=1234&lang=en');
  });
});

describe('cleanUtmAfterAnalytics', () => {
  const g = globalThis as unknown as Record<string, unknown>;
  const saved = { window: g.window, History: g.History };
  afterEach(() => {
    g.window = saved.window;
    g.History = saved.History;
  });

  function fakeBrowser(href: string, withGtag: boolean) {
    const queued: unknown[][] = [];
    const replaced: string[] = [];
    const win = {
      location: { href },
      history: { state: { iboxDetail: true } },
      gtag: withGtag ? (...args: unknown[]) => queued.push(args) : undefined,
    };
    g.window = win;
    g.History = {
      prototype: {
        replaceState(_state: unknown, _title: string, url: string) {
          replaced.push(url);
          win.location.href = url;
        },
      },
    };
    return { queued, replaced, win };
  }

  test('waits for GA to have read the tagged URL, then cleans it without a page view', () => {
    const { queued, replaced } = fakeBrowser('https://ibox.yukai.dev/?utm_source=x', true);
    cleanUtmAfterAnalytics('G-TEST1234');
    expect(replaced).toEqual([]);
    expect(queued[0].slice(0, 3)).toEqual(['get', 'G-TEST1234', 'session_id']);
    (queued[0][3] as () => void)();
    expect(replaced).toEqual(['https://ibox.yukai.dev/']);
  });

  test('does nothing when analytics is off or there are no tags', () => {
    const off = fakeBrowser('https://ibox.yukai.dev/?utm_source=x', false);
    cleanUtmAfterAnalytics('G-TEST1234');
    cleanUtmAfterAnalytics(undefined);
    expect(off.replaced).toEqual([]);
    const clean = fakeBrowser('https://ibox.yukai.dev/', true);
    cleanUtmAfterAnalytics('G-TEST1234');
    expect(clean.queued).toEqual([]);
  });
});

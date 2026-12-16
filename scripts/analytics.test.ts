import { describe, expect, test } from 'bun:test';
import { appAnalyticsScript, measurementId, staticAnalyticsScript } from './analytics';

const ID = 'G-TEST123456';
const INDEX_HTML = await Bun.file(new URL('../index.html', import.meta.url)).text();
const inline = (html: string, id: string) => html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`))?.[1] ?? '';

/** Runs index.html's #incoming-link script against a fake address bar */
function runIncomingLink(path: string, { failReplace = false } = {}) {
  const url = new URL(path, 'https://ibox.yukai.dev');
  const replaced: string[] = [];
  const win: Record<string, unknown> = {
    location: { search: url.search, pathname: url.pathname, hash: url.hash },
    history: {
      state: null,
      replaceState: (_state: unknown, _title: string, next: string) => {
        if (failReplace) throw new Error('SecurityError');
        replaced.push(next);
      },
    },
  };
  new Function('window', inline(INDEX_HTML, 'incoming-link'))(win);
  return { replaced, handed: win.__incomingLink as Record<string, string> | undefined };
}

describe('index.html #incoming-link', () => {
  test('takes box and lang out of the address before anything else runs, keeping the rest as written', () => {
    expect(runIncomingLink('/?box=1234&lang=en')).toEqual({ replaced: ['/'], handed: { box: '1234', lang: 'en' } });
    expect(runIncomingLink('/?utm_source=threads&box=%E5%A4%A7&utm_medium=a%20b#x')).toEqual({
      replaced: ['/?utm_source=threads&utm_medium=a%20b#x'],
      handed: { box: '大' },
    });
    expect(runIncomingLink('/?b%6Fx=9').handed).toEqual({ box: '9' });
  });

  test('leaves a clean address alone', () => {
    expect(runIncomingLink('/')).toEqual({ replaced: [], handed: {} });
    expect(runIncomingLink('/?utm_source=x')).toEqual({ replaced: [], handed: {} });
  });

  test('when it fails, nothing is handed over, so analytics stays off', () => {
    expect(runIncomingLink('/?box=1', { failReplace: true }).handed).toBeUndefined();
  });

  test('is the first script in <head>, and the analytics tag comes right after it', () => {
    const head = INDEX_HTML.slice(0, INDEX_HTML.indexOf('</head>'));
    const firstScript = head.indexOf('<script');
    expect(firstScript).toBe(head.indexOf('<script id="incoming-link">'));
    const placeholder = head.indexOf('<!--analytics-->');
    expect(placeholder).toBeGreaterThan(firstScript);
    expect(head.indexOf('<script', firstScript + 1)).toBeGreaterThan(placeholder);
  });
});

describe('measurementId', () => {
  test('unset or blank turns analytics off; a malformed ID fails the build', () => {
    expect(measurementId(undefined)).toBeNull();
    expect(measurementId('  ')).toBeNull();
    expect(measurementId(` ${ID} `)).toBe(ID);
    expect(() => measurementId('UA-12345-1')).toThrow();
    expect(() => measurementId('G-1234"><script>')).toThrow();
  });
});

describe('app tag', () => {
  test('nothing at all without an ID', () => {
    expect(appAnalyticsScript(null)).toBe('');
  });

  /** Runs the tag in a fake page and returns what it did */
  function runAppTag(incoming: object | undefined) {
    const listeners: Record<string, () => void> = {};
    const appended: { async?: boolean; src?: string }[] = [];
    const idle: (() => void)[] = [];
    const win: Record<string, unknown> = {
      __incomingLink: incoming,
      requestIdleCallback: (fn: () => void) => idle.push(fn),
      addEventListener: (type: string, fn: () => void) => {
        listeners[type] = fn;
      },
    };
    const document = { createElement: () => ({}), head: { appendChild: (el: { src?: string }) => appended.push(el) } };
    // The tag runs as a classic script, where globals are window's properties
    new Function('window', 'document', `with(window){${inline(appAnalyticsScript(ID), 'analytics')}}`)(win, document);
    return { win, listeners, appended, idle };
  }

  test('queues the page view with privacy settings, and loads gtag.js only once the page has loaded and is idle', () => {
    const { win, listeners, appended, idle } = runAppTag({});
    expect(typeof win.gtag).toBe('function');
    const queued = (win.dataLayer as IArguments[]).map((args) => [...args]);
    expect(queued[0][0]).toBe('js');
    expect(queued[1]).toEqual(['config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false, content_group: 'app' }]);
    expect(appended).toEqual([]);
    listeners.load();
    expect(appended).toEqual([]);
    for (const fn of idle) fn();
    expect(appended).toEqual([{ async: true, src: `https://www.googletagmanager.com/gtag/js?id=${ID}` }]);
  });

  test('stays off if #incoming-link did not clean the address', () => {
    const { win, listeners } = runAppTag(undefined);
    expect(win.gtag).toBeUndefined();
    expect(win.dataLayer).toBeUndefined();
    expect(listeners).toEqual({});
  });
});

describe('static page tag', () => {
  test('nothing without an ID; otherwise gtag.js with the page kind as content group', () => {
    expect(staticAnalyticsScript(null, 'box')).toBe('');
    const tag = staticAnalyticsScript(ID, 'district');
    expect(tag).toContain(`<script async src="https://www.googletagmanager.com/gtag/js?id=${ID}"></script>`);
    expect(tag).toContain('"allow_google_signals":false');
    expect(tag).toContain('"allow_ad_personalization_signals":false');
    expect(tag).toContain('"content_group":"district"');
    expect(tag).toContain("closest('a[data-directions]')");
  });
});

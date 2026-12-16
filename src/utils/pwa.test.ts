import { expect, test } from 'bun:test';
import { dismissedRecently } from './pwa';

const now = Date.parse('2026-12-16T12:00:00Z');

test('a dismissal holds for seven days', () => {
  expect(dismissedRecently('2026-12-16T11:00:00Z', now)).toBe(true);
  expect(dismissedRecently('2026-12-10T12:00:01Z', now)).toBe(true);
  expect(dismissedRecently('2026-12-09T12:00:00Z', now)).toBe(false);
});

test('missing, malformed or future values never hide the card', () => {
  expect(dismissedRecently(null, now)).toBe(false);
  expect(dismissedRecently('', now)).toBe(false);
  expect(dismissedRecently('yesterday', now)).toBe(false);
  expect(dismissedRecently('2027-01-01T00:00:00Z', now)).toBe(false);
});

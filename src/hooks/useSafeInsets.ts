import { useSyncExternalStore } from 'react';
import type { Insets } from '../utils/mapView';

const NONE: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
let current: Insets = NONE;
let probe: HTMLDivElement | null = null;

/**
 * Reads `--safe-top/right/bottom/left` in pixels through a hidden element padded by them: the
 * variables hold `env()` (or the standalone minimum), which only resolves on a real property.
 */
function read(): Insets {
  if (!probe) {
    probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText =
      'position:fixed;visibility:hidden;pointer-events:none;inset:0 auto auto 0;' +
      'padding:var(--safe-top) var(--safe-right) var(--safe-bottom) var(--safe-left)';
    document.body.appendChild(probe);
  }
  const style = getComputedStyle(probe);
  const next = {
    top: Number.parseFloat(style.paddingTop) || 0,
    right: Number.parseFloat(style.paddingRight) || 0,
    bottom: Number.parseFloat(style.paddingBottom) || 0,
    left: Number.parseFloat(style.paddingLeft) || 0,
  };
  const same = next.top === current.top && next.right === current.right && next.bottom === current.bottom && next.left === current.left;
  if (!same) current = next;
  return current;
}

function subscribe(onChange: () => void): () => void {
  // Insets change with the orientation (a resize) and with the classes or inline variables on
  // <html> (the iOS standalone minimum, or a test harness setting them)
  const update = () => {
    const before = current;
    if (read() !== before) onChange();
  };
  window.addEventListener('resize', update);
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
  return () => {
    window.removeEventListener('resize', update);
    observer.disconnect();
  };
}

/** The safe-area insets in pixels, as the CSS variables the layout uses */
export function useSafeInsets(): Insets {
  return useSyncExternalStore(subscribe, read, () => NONE);
}

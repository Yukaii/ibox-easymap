import { useEffect } from 'react';

function isEditableFocused(): boolean {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return false;
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable;
}

/**
 * Keeps the app shell (sized by `--app-height`, falling back to 100dvh) equal to the part
 * of the screen the user can actually see.
 *
 * iOS doesn't shrink the layout viewport for the on-screen keyboard: it pans the whole page up
 * by up to the keyboard height, dragging the navbar and search box off the top. While a text
 * field has focus we size the shell to the visual viewport (the area above the keyboard) and
 * scroll the pan back to 0, so the search bar stays put and the map shrinks instead. When
 * nothing is focused the variable is cleared and CSS's 100dvh takes over again. Pinch zoom
 * also shrinks the visual viewport, so we leave the layout alone unless the scale is 1.
 */
export function useVisibleViewportHeight(): void {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const root = document.documentElement;
    let raf = 0;

    const sync = () => {
      raf = 0;
      const keyboardMode = isEditableFocused() && Math.abs(vv.scale - 1) < 0.01;
      if (!keyboardMode) {
        root.style.removeProperty('--app-height');
        return;
      }
      root.style.setProperty('--app-height', `${Math.round(vv.height)}px`);
      if (window.scrollY !== 0 || vv.offsetTop !== 0) window.scrollTo(0, 0);
    };
    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(sync);
    };
    // focusout fires before the next element gets focus, so check after it settles
    const onFocusOut = () => window.setTimeout(schedule, 0);

    vv.addEventListener('resize', schedule);
    vv.addEventListener('scroll', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    document.addEventListener('focusin', schedule);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      vv.removeEventListener('resize', schedule);
      vv.removeEventListener('scroll', schedule);
      window.removeEventListener('scroll', schedule);
      document.removeEventListener('focusin', schedule);
      document.removeEventListener('focusout', onFocusOut);
      root.style.removeProperty('--app-height');
    };
  }, []);
}
